import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn
} from 'typeorm';
import { NotificationRequest } from './notification-request.entity';
import { BaseAttributeEntity } from 'src/common/entites/base.entity';

export enum AttemptStatus {
    SUCCESS = 'SUCCESS',
    FAILURE = 'FAILURE',
}

@Entity('notification_attempt_logs')
export class NotificationAttemptLog extends BaseAttributeEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ManyToOne(() => NotificationRequest, (request) => request.attempt_logs, {
        onDelete: 'CASCADE' // Optional: Automatically delete logs if the request is deleted
    })
    @JoinColumn({ name: 'request_id' })
    request: NotificationRequest;

    @Column({ name: 'channel_used', length: 20 })
    channel_used: string;

    @Column({
        type: 'enum',
        enum: AttemptStatus,
    })
    status: AttemptStatus;

    @Column({ name: 'error_message', type: 'text', nullable: true })
    error_message: string;

    @Column({ name: 'response', type: 'jsonb', nullable: true })
    response: Record<string, any>;
}