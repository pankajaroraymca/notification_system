import { BaseAttributeEntity } from "src/common/entites/base.entity";
import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Entity('daily_notification_limits')
@Index(['category_id', 'channel_id', 'date'], { unique: true })
export class DailyNotificationLimit extends BaseAttributeEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    category_id: number;

    @Column()
    channel_id: number;

    @Column({ type: 'date' })
    date: Date;

    @Column({ default: 0 })
    count: number;

    @Column()
    limit: number;
}