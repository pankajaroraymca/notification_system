import { Injectable, Logger, OnModuleInit, Inject } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';

// Assuming IQueueService and IQueueMessage are defined in your interfaces
import { IQueueMessage, IQueueService } from '../notification/interface/queue.interface';

@Injectable()
export class KafkaQueueService implements IQueueService, OnModuleInit {
    private readonly logger = new Logger(KafkaQueueService.name);

    constructor(
        @Inject('KAFKA_NOTIFICATION') private readonly kafkaClient: ClientKafka,
    ) {}

    async onModuleInit() {
        try {
            this.logger.log('Connecting to Kafka producer...');
            await this.kafkaClient.connect();
            this.logger.log('Kafka producer connected successfully.');
        } catch (error) {
            this.logger.error('Failed to connect Kafka producer', error);
        }
    }

    /**
     * Publishes a message to a Kafka topic.
     * @param topic The Kafka topic to publish to.
     * @param message The payload to send. It should contain a unique 'id' for the Kafka key.
     */
    async publish(topic: string, message: any): Promise<void> {
        try {
            // Use send() for guaranteed delivery acknowledgment from the broker.
            // Use emit() for fire-and-forget semantics.
            // Here, we use emit() for simplicity.
         
            const result = this.kafkaClient.emit(topic, message);
            await lastValueFrom(result);
        } catch (error) {
            this.logger.error(`Failed to publish message to topic ${topic}`, error);
            throw error;
        }
    }
}