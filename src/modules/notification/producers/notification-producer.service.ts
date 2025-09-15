import { Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Hospital } from 'src/modules/hospital/entities/hospital.entity';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { CategoryChannelConfig } from './entities/category-channel-config.entity';
import { NotificationRequestDto } from './dto/notification.dto';
import { KafkaQueueService } from '../../kafka/kafka-queue.service';
import { RedisService } from '../../cache/notification-cache.service';
import { NotificationTracking } from './entities/notifications.entity';
import { NotificationStatus } from 'src/common/enums/helper.enum';
import { CategoryChannelCredential } from './entities/creds.entity';


/*
    Notification Producer Service
    - Handles incoming notification requests
    - Determines the appropriate channels based on hospital category and priority
    - Sends the notification request to Kafka for processing by consumers

    Caching Strategy:
    - Hospital Configs (category, channels) are cached in Redis for 1 hour
    - This reduces DB load for frequent requests from the same hospital

    Error Handling:
    - If hospital or config not found, throws error
    - Creates a FAILED tracking record if any step fails
    - Logs all key actions for observability

    Note: In a real-world scenario, sensitive credentials should be managed securely and not sent directly to consumers.

    Future Improvements:
    - Separate producer and consumer services for better scalability
    - Enhanced error handling and retries
*/

@Injectable()
export class NotificationProducerService {
    constructor(
        @InjectRepository(Hospital)
        private hospitalRepo: Repository<Hospital>,
        @InjectRepository(CategoryChannelConfig)
        private categoryChannelRepo: Repository<CategoryChannelConfig>,
        @InjectRepository(CategoryChannelCredential)
        private credentialsRepo: Repository<CategoryChannelCredential>,
        @InjectRepository(NotificationTracking)
        private trackingRepo: Repository<NotificationTracking>,
        private redisService: RedisService,
        private kafkaService: KafkaQueueService,
    ) { }

    async sendNotification(request: NotificationRequestDto) {
        const traceId = uuidv4();

        try {
            console.log("started");

            // 1. Get hospital config (with caching)
            const hospitalConfig = await this.getHospitalConfig(request.hospitalId);

            if (!hospitalConfig) {
                throw new Error(`Hospital ${request.hospitalId} not found or not configured`);
            }

            const personalizationData = {
                patientName: request.userName || 'Patient',
                hospitalName: hospitalConfig.hospitalName,
                reportLink: 'https://example.com/report/123', // Example link
            };

            // NEW: Pre-render a message for EACH channel
            const renderedMessages = {};
            for (const channel of hospitalConfig.channels) {
                if (channel.template) {
                    renderedMessages[channel.channelName] = this.personalizeTemplate(
                        channel.template,
                        personalizationData
                    );
                }
            }

            // 2. Get primary channel (highest priority)
            const primaryChannel = hospitalConfig.channels[0];

            const trackingRecord = this.trackingRepo.create({
                trace_id: traceId,
                hospital_id: request.hospitalId,
                status: NotificationStatus.QUEUED,
                user_mobile: request.mobile,
                template: 'Hello',
            });

            await this.trackingRepo.save(trackingRecord);

            // 4. Create notification payload
            // We should not send credentials of all channels to consumer. Consumer should request channels creds from common service or vault
            // And cache it in mmemory for some time. But for simplicity, we are sending it here
            const notificationPayload = {
                // kafka payload
                id: uuidv4(), // Unique ID for Kafka key
                traceId: traceId,
                priority: 'high',

                // our app payload
                hospitalId: request.hospitalId,
                mobile: request.mobile,
                message: 'Hello',
                hospitalName: hospitalConfig.hospitalName,
                categoryId: hospitalConfig.categoryId,
                channels: hospitalConfig.channels,
                credentials: hospitalConfig.credentials,
                renderedMessages,
                timestamp: new Date().toISOString(),
                currentPriority: primaryChannel.priority,
            };

            await this.kafkaService.publish('notification_queue', notificationPayload);

            return {
                success: true,
                traceId,
                message: 'Notification queued successfully',
                primaryChannel: primaryChannel.channelName,
            };

        } catch (error) {
            console.log("Error in sendNotification:", error.message);

            // Create failed tracking record
            const failedRecord = this.trackingRepo.create({
                trace_id: traceId,
                hospital_id: request.hospitalId,
                status: NotificationStatus.FAILED,
                user_mobile: request.mobile,
                template: 'Hello',
            });

            await this.trackingRepo.save(failedRecord);
            throw error;
        }
    }

    private async getHospitalConfig(hospitalId: number) {
        const cacheKey = `hospital_config:${hospitalId}`;

        // Try cache first
        const cachedConfig = await this.redisService.get(cacheKey);
        if (cachedConfig) {
            console.log(`Cache hit for hospital ${hospitalId}`);
            return JSON.parse(cachedConfig);
        }

        // Fetch from database
        const hospital = await this.hospitalRepo.findOne({
            where: { id: hospitalId },
            relations: ['category'],
        });

        if (!hospital) {
            return null;
        }

        // Get channels for this hospital category
        const categoryChannels = await this.categoryChannelRepo.find({
            where: {
                category_id: hospital.category_id,
                is_active: true,
            },
            relations: ['channel'],
            order: { priority: 'ASC' },
        });

        if (categoryChannels.length === 0) {
            return null;
        }

        // Get credentials for each channel
        // Right Now , we are fetching only active credentials. In future, we can enhance this to fetch based on expiry or other criteria.
        // Also, credentials should not be fetched from database, we should use credentials management service or vault in real world applications.
        // But for simplicity, we are doing it this way.
        const credentials = {};
        for (const categoryChannel of categoryChannels) {
            const cred = await this.credentialsRepo.findOne({
                where: {
                    category_channel_config_id: categoryChannel.id,
                    is_active: true,
                },
            });

            if (cred) {
                credentials[categoryChannel.channel.name] = {
                    sid: cred.sid,
                    token: cred.token,
                    fromNumber: cred.from_number,
                    expires_at: cred.expires_at,
                };
            }
        }

        const hospitalConfig = {
            hospitalId: hospital.id,
            hospitalName: hospital.name,
            categoryId: hospital.category_id,
            categoryName: hospital.category.name,
            channels: categoryChannels.map(cc => ({
                channelId: cc.id,
                channelName: cc.channel.name,
                priority: cc.priority,
                template: cc.template_content,
                dailyLimit: cc.daily_limit
            })),
            credentials,
        };

        // Cache for 1 hour
        await this.redisService.setex(cacheKey, 3600, JSON.stringify(hospitalConfig));

        return hospitalConfig;
    }

    // You would keep this helper function inside the producer service
    private personalizeTemplate(template: string, data: Record<string, any>): string {
        let message = template;
        for (const key in data) {
            message = message.replace(new RegExp(`{${key}}`, 'g'), data[key]);
        }
        return message;
    }
}