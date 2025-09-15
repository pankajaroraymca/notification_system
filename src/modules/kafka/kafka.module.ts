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
                        clientId: process.env.KAFKA_PRODUCER_CLIENT_ID,
                        brokers: [process.env.KAFKA_BROKERS], // Your Kafka brokers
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