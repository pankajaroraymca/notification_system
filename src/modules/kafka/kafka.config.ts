import { KafkaOptions, Transport } from '@nestjs/microservices';

export function getKafkaConfig(groupId: string): KafkaOptions {
  return {
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: 'notification-service',
        brokers: ['localhost:9092'], // change to your Kafka cluster
      },
      consumer: {
        groupId, // each category consumer has different groupId
      },
    },
  };
}
