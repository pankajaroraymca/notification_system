import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HospitalCategory } from './modules/hospital/entities/hospital-category';
import { Hospital } from './modules/hospital/entities/hospital.entity';
import { User } from './modules/users/entities/user.entity';
import { CategoryChannelConfig } from './modules/notification/producers/entities/category-channel-config.entity';
import { KafkaModule } from './modules/kafka/kafka.module';
import { ConfigModule } from '@nestjs/config';
import { NotificationModule } from './modules/notification/notification.module';
import { NotificationTracking } from './modules/notification/producers/entities/notifications.entity';
import { NotificationRequest } from './modules/notification/consumers/entities/notification-request.entity';
import { NotificationAttemptLog } from './modules/notification/consumers/entities/notification-attempt-log.entity';
import { CategoryChannelCredential } from './modules/notification/producers/entities/creds.entity';
import { NotificationChannel } from './modules/notification/producers/entities/notification-channels.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true, // makes ConfigModule available everywhere
      envFilePath: '.env', // load from .env file
    }),
    TypeOrmModule.forRoot({
      type: 'postgres', 
      host: process.env.DB_HOST,
      port: 5432,
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE,
      entities: [HospitalCategory, Hospital, User, NotificationChannel, CategoryChannelConfig, CategoryChannelCredential, NotificationTracking, NotificationRequest, NotificationAttemptLog],
      schema: process.env.DB_SCHEMA || 'public',
      synchronize: true, // auto-create schema in dev (disable in prod!)
    }),
    TypeOrmModule.forFeature([HospitalCategory, Hospital, User, NotificationChannel, CategoryChannelConfig, CategoryChannelCredential, NotificationTracking, NotificationRequest, NotificationAttemptLog]),
    KafkaModule,
    NotificationModule
  ],
  controllers: [AppController],
  providers: [
    AppService
  ]
})
export class AppModule { }
