import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationRequest, OverallNotificationStatus } from './entities/notification-request.entity';
import { AttemptStatus, NotificationAttemptLog } from './entities/notification-attempt-log.entity';
import { NotificationStrategyFactory } from './strategies/notification-strategy.factory';
import { KafkaQueueService } from '../../kafka/kafka-queue.service';
import { RedisService } from '../../cache/notification-cache.service';

/*
    This consumer processes notification jobs from the 'notification_queue' Kafka topic.
    It implements a robust retry and fallback mechanism across multiple channels
    based on priority and daily limits.

    Key Features:
    - Master Record: Each notification request has a master record in NotificationRequest table.
    - Attempt Logs: Each attempt (success or failure) is logged in NotificationAttemptLog table.
    - Channel Selection: For each attempt, only the channel matching the current priority is used.
    - Daily Limits: Respects daily sending limits per channel using Redis for rate limiting.
    - Fallback Logic: On failure, it retries with the next priority channel if available.
    - Final Status: Updates the master record status to SENT or FAILED and publishes final status to another Kafka topic.

    Error Handling:
    - Catches all errors to prevent message reprocessing loops.
    - Moves messages to a Dead Letter Queue (DLQ) if all channels fail or on critical errors.

    Note: In a real-world scenario, sensitive credentials should be managed securely and not sent directly to consumers.

    Future Improvements:
    - Separate producer and consumer services for better scalability
    - Enhanced error handling and retries
*/

@Controller()
export class NotificationConsumer {
    private readonly logger = new Logger(NotificationConsumer.name);

    constructor(
        @InjectRepository(NotificationRequest)
        private requestRepository: Repository<NotificationRequest>,
        @InjectRepository(NotificationAttemptLog)
        private attemptLogRepository: Repository<NotificationAttemptLog>,
        private readonly strategyFactory: NotificationStrategyFactory,
        private readonly kafkaService: KafkaQueueService,
        private readonly redisService: RedisService,
    ) { }

    @MessagePattern('notification_queue')
    async handleCentralNotifications(@Payload() data: any) {
        try {
            this.logger.log(`Processing job: ${data.traceId} | Priority: ${data.currentPriority}`);
            console.log("Received data:", data);


            // Step 1: Find the master record or create it on the first attempt
            let request = await this.requestRepository.findOneBy({ id: data.id });
            if (!request) {
                if (data.currentPriority === 1) {
                    request = this.requestRepository.create({
                        id: data.id,
                        trace_id: data.traceId,
                        user_mobile: data.mobile,
                        template: data.message,
                        status: OverallNotificationStatus.PENDING,
                    });
                } else {
                    this.logger.error(`NotificationRequest with ID ${data.id} not found for a retry attempt.`);
                    return;
                }
            }
            await this.requestRepository.save(request);

            // Step 2: Select ONLY the channel for the current attempt
            const channelToTry = data.channels.find(c => c.priority === data.currentPriority);
            if (!channelToTry) {
                const reason = `Configuration error: No channel for priority ${data.currentPriority}.`;
                await this.handleFinalFailure(request, data, reason);
                return;
            }

            let slotReserved = false;

            try {
                if (channelToTry.dailyLimit > 0) {
                    slotReserved = await this.redisService.reserveSlot(
                        `${data.categoryId}_${channelToTry.channelId}`,
                        channelToTry.dailyLimit,
                    );

                    if (!slotReserved) {
                        // Limit is reached. Throw an error to trigger the fallback logic immediately.
                        throw new Error(`Daily limit of ${channelToTry.dailyLimit} reached for ${channelToTry.channelName} for category Id:${data.categoryId}`);
                    }
                }

                // Step 3: Execute the strategy for the selected channel
                const strategy = this.strategyFactory.getStrategy(channelToTry.channelName);
                // Get credentials for the channel from the payload
                // In real-world, credentials should be fetched from secure vault or service
                const credentials = data.credentials[channelToTry.channelName];
                const result = await strategy.send({ recipient: data.mobile, message: data.renderedMessages[channelToTry.channelName], credentials });

                if (!result.success) {
                    throw new Error(JSON.stringify(result['error']));
                }

                // Step 4: Handle SUCCESS
                this.logger.log(`Success for job ${data.traceId} via ${channelToTry.channelName}`);
                await this.logAttempt(request, channelToTry.channelName, AttemptStatus.SUCCESS, result.response);
                request.status = OverallNotificationStatus.SENT;
                await this.requestRepository.save(request);
                await this.publishFinalStatus(request, data, channelToTry.channelName);

            } catch (error) {
                // Step 5: Handle FAILURE
                const errorMessage = `Failed on ${channelToTry.channelName}: ${error.message}`;
                this.logger.warn(`Failure for job ${data.traceId}. ${errorMessage}`);

                // Release the reserved slot if we had successfully reserved one
                if (slotReserved) {
                    await this.redisService.releaseSlot( `${data.categoryId}_${channelToTry.channelId}`);
                    this.logger.log(`Released rate limit slot for channel ID ${channelToTry.channelId} due to failure.`);
                }

                await this.logAttempt(request, channelToTry.channelName, AttemptStatus.FAILURE, error.message);

                request.attempt_count++;
                request.last_error_message = errorMessage;
                request.status = OverallNotificationStatus.IN_PROGRESS;
                await this.requestRepository.save(request);

                // Step 6: Check for a fallback channel
                const nextChannel = data.channels.find(c => c.priority === data.currentPriority + 1);

                if (nextChannel) {
                    this.logger.log(`Re-queuing job ${data.id} for next channel: ${nextChannel.channelName}`);
                    await this.kafkaService.publish('notification_queue', { ...data, currentPriority: data.currentPriority + 1 });
                } else {
                    await this.handleFinalFailure(request, data, request.last_error_message);
                }
            }
        } catch (error) {

            // This block catches ANY unexpected error from the code above.
            this.logger.error(
                `CRITICAL ERROR processing message. Moving to DLQ. Job ID: ${data?.traceId}`,
                error.stack,
            );

            // Move the poisonous message to the DLQ so it doesn't block the queue.
            await this.kafkaService.publish('notification_dlq_queue', data);

            // By catching the error, this function will now complete successfully,
            // allowing NestJS to acknowledge the original message and break the loop.

        }

    }

    private async handleFinalFailure(request: NotificationRequest, data: any, reason: string) {
        this.logger.error(`💀 All channels failed for notification ${data.traceId}. Pushing to DLQ. Reason: ${reason}`);
        request.status = OverallNotificationStatus.FAILED;
        await this.requestRepository.save(request);
        await this.kafkaService.publish('notification_dlq_queue', data);
        await this.publishFinalStatus(request, data, null);
    }

    private async logAttempt(request: NotificationRequest, channelUsed: string, status: AttemptStatus, responseOrError: any) {
        const attempt = this.attemptLogRepository.create({
            request,
            channel_used: channelUsed,
            status,
            response: status === AttemptStatus.SUCCESS ? responseOrError : null,
            error_message: status === AttemptStatus.FAILURE ? String(responseOrError) : null,
        });
        await this.attemptLogRepository.save(attempt);
    }

    private async publishFinalStatus(request: NotificationRequest, data: any, successfulChannel: string | null) {
        const finalStatusPayload = {
            id: request.id,
            traceId: data.traceId,
            status: request.status,
            channelUsed: successfulChannel,
            errorMessage: request.last_error_message,
            timestamp: new Date().toISOString(),
        };
        this.logger.log(`Publishing final status for ${data.traceId}: ${request.status}`);
        await this.kafkaService.publish('notification_status_updates_topic', finalStatusPayload);
    }
}