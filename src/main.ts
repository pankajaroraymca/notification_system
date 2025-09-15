import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { getKafkaConfig } from './modules/kafka/kafka.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Attach microservice listeners
  app.connectMicroservice(getKafkaConfig('notification-consumer-group')); // 1 consumer group and also only one consumer in it.

  // Right now my producer and consumer are in the same service. In future they can be separated for better scalability.
  await app.startAllMicroservices();

  await app.listen(process.env.PORT);
  console.log(`Server is running on http://localhost:${process.env.PORT}`);

}
bootstrap();
