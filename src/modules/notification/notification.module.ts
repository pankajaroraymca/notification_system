import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CacheModule } from '@nestjs/cache-manager';
import { CategoryChannelConfig } from './producers/entities/category-channel-config.entity';
import { NotificationProducerService } from './producers/notification-producer.service';
import { NotificationConsumer } from './consumers/notification.consumer';
import { KafkaModule } from '../kafka/kafka.module';
import { KafkaQueueService } from '../kafka/kafka-queue.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { HealthController } from './producers/controllers/health.controller';
import { redisStore } from 'cache-manager-ioredis-yet'; // Using ioredis for better performance and features
import { RedisService } from '../cache/notification-cache.service';
import { Hospital } from '../hospital/entities/hospital.entity';
import { NotificationTracking } from './producers/entities/notifications.entity';
import { NotificationController } from './producers/controllers/notification.controller';
import { WhatsappStrategy } from './consumers/strategies/whatsapp.strategy';
import { SmsStrategy } from './consumers/strategies/sms.strategy';
import { NotificationStrategyFactory } from './consumers/strategies/notification-strategy.factory';
import { NOTIFICATION_STRATEGIES } from './consumers/strategies/notification.strategy';
import { NotificationRequest } from './consumers/entities/notification-request.entity';
import { NotificationAttemptLog } from './consumers/entities/notification-attempt-log.entity';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { CategoryChannelCredential } from './producers/entities/creds.entity';
import { NotificationChannel } from './producers/entities/notification-channels.entity';
import { NotificationStatusListenerService } from './producers/notification-status-listner.service';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            Hospital,
            NotificationTracking,
            NotificationChannel,
            CategoryChannelConfig,
            CategoryChannelCredential,
            NotificationRequest,
            NotificationAttemptLog,
        ]),
        ClientsModule.register([
            {
                name: 'KAFKA_NOTIFICATION', // The token KafkaQueueService uses
                transport: Transport.KAFKA,
                options: {
                    client: {
                        clientId: 'notification-producer',
                        brokers: ['localhost:9092'], // Your Kafka brokers
                    },
                    producer: {
                        allowAutoTopicCreation: true,
                    },
                },
            },
        ]),
    ],
    providers: [
        NotificationProducerService,
        RedisService,
        WhatsappStrategy,
        SmsStrategy,
        NotificationStrategyFactory,
        KafkaQueueService,
        NotificationConsumer
    ],
    controllers: [HealthController, NotificationController, NotificationConsumer, NotificationStatusListenerService],
    exports: [NotificationProducerService, RedisService],
})
export class NotificationModule { }