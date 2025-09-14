import { BaseAttributeEntity } from 'src/common/entites/base.entity';
import { NotificationChannelEnum, NotificationStatus } from 'src/common/enums/helper.enum';
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

// Use dynamo db for notification tracking in future

@Entity('notification_tracking')
@Index(['trace_id'])
@Index(['hospital_id', 'created_at'])
export class NotificationTracking extends BaseAttributeEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'trace_id', type: 'uuid' })
    trace_id: string; // Same for all attempts of same notification

    @Column({ name: 'hospital_id' })
    hospital_id: number

    @Column({ type: 'enum', enum: NotificationStatus })
    status: NotificationStatus

    @Column({ name: 'user_mobile', length: 20 })
    user_mobile: string;

    @Column({ name: 'user_email', length: 100, nullable: true })
    user_email: string;

    @Column({ type: 'text' })
    template: string;

    /**
   * Stores the last error message for quick debugging.
   * Very useful for messages that end up in the DLQ.
   */
    @Column({ name: 'last_error_message', type: 'text', nullable: true })
    last_error_message: string;
}