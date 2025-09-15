import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationStatus } from 'src/common/enums/helper.enum';
import { NotificationTracking } from './entities/notifications.entity';

/*
    Notification Status Listener Service
    - Listens to status updates from notification channels via Kafka
    - Updates the NotificationTracking records in the database based on status updates
    - Handles errors gracefully to avoid message reprocessing loops
    - Logs all key actions for observability

    Note: In a real-world scenario, this service could be part of a separate microservice dedicated to handling status updates.

    Future Improvements:
    - Implement more granular status updates (e.g., DELIVERED, READ)
*/

@Controller()
export class NotificationStatusListenerService {
    private readonly logger = new Logger(NotificationStatusListenerService.name);

    constructor(
        @InjectRepository(NotificationTracking)
        private readonly trackingRepo: Repository<NotificationTracking>,
    ) { }

    @MessagePattern('notification_status_updates_topic')
    async handleStatusUpdate(@Payload() data: any) {
        this.logger.log(`Received status update for notification ID: ${data.traceId}, Status: ${data.status}`);

        try {
            // Find the original record using the notification_id we saved
            const trackingRecord = await this.trackingRepo.findOneBy({
                trace_id: data.traceId,
            });

            if (!trackingRecord) {
                this.logger.warn(`No tracking record found for notification ID: ${data.traceId}. Ignoring update.`);
                return;
            }

            // Update the status from QUEUED to SENT or FAILED
            trackingRecord.status = data.status === 'SENT'
                ? NotificationStatus.SENT
                : NotificationStatus.FAILED;

            await this.trackingRepo.save(trackingRecord);
            this.logger.log(`Updated tracking record for trace ID ${trackingRecord.trace_id} to ${trackingRecord.status}`);

        } catch (error) {
            this.logger.error(`Failed to process status update for notification ID: ${data.traceId}`, error.stack);
            // Catch error to ensure message is acknowledged and avoids a retry loop
        }
    }
}