import {
    Entity,
    PrimaryColumn,
    Column,
    OneToMany,
    CreateDateColumn,
    UpdateDateColumn
} from 'typeorm';
import { NotificationAttemptLog } from './notification-attempt-log.entity';
import { BaseAttributeEntity } from 'src/common/entites/base.entity';

export enum OverallNotificationStatus {
    PENDING = 'PENDING',
    IN_PROGRESS = 'IN_PROGRESS',
    SENT = 'SENT',
    FAILED = 'FAILED',
}

@Entity('notification_requests')
export class NotificationRequest extends BaseAttributeEntity {
    @PrimaryColumn('uuid')
    id: string;

    @Column({ name: 'trace_id', type: 'uuid' })
    trace_id: string;

    @Column({ name: 'user_mobile', length: 20 })
    user_mobile: string;

    @Column({ name: 'user_email', nullable: true, length: 100 })
    user_email: string;

    @Column({ type: 'text' })
    template: string;

    @Column({
        type: 'enum',
        enum: OverallNotificationStatus,
        default: OverallNotificationStatus.PENDING,
    })
    status: OverallNotificationStatus;

    @Column({ name: 'attempt_count', type: 'smallint', default: 0 })
    attempt_count: number;

    @Column({ name: 'last_error_message', type: 'text', nullable: true })
    last_error_message: string;

    @OneToMany(() => NotificationAttemptLog, (log) => log.request)
    attempt_logs: NotificationAttemptLog[];
}