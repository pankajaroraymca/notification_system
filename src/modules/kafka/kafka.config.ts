import { KafkaOptions, Transport } from '@nestjs/microservices';

export function getKafkaConfig(groupId: string): KafkaOptions {
  return {
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: process.env.KAFKA_CLIENT_ID,
        brokers: [process.env.KAFKA_BROKERS], // change to your Kafka cluster
      },
      consumer: {
        groupId, // each category consumer has different groupId
      },
    },
  };
}
