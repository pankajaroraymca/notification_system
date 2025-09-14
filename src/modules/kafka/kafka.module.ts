import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { KafkaQueueService } from './kafka-queue.service';

@Module({
    imports: [
        ClientsModule.register([
            {
                name: 'KAFKA_NOTIFICATION',
                transport: Transport.KAFKA,
                options: {
                    client: {
                        clientId: 'notification-producer',
                        brokers: ['localhost:9092'], // Your Kafka brokers
                    },
                    producer: {
                        // Optional: Add any Kafkajs producer options here
                        allowAutoTopicCreation: true,
                    },
                },
            },
        ]),
    ],
    providers: [KafkaQueueService], // Provide the service here
    exports: [KafkaQueueService],   // Export the service here
})
export class KafkaModule {}