import { BaseAttributeEntity } from "src/common/entites/base.entity";
import { NotificationChannelEnum } from "src/common/enums/helper.enum";
import { Column, Entity, Index, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { CategoryChannelConfig } from "./category-channel-config.entity";

@Entity('notification_channels')
@Index(['name', 'is_active'])
export class NotificationChannel extends BaseAttributeEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: 'enum', enum: NotificationChannelEnum })
    @Index()
    name: NotificationChannelEnum; // WHATSAPP, SMS, EMAIL, PUSH

    @Column({ length: 100 })
    display_name: string;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({ type: 'json', nullable: true })
    config: {
        rate_limit_per_second?: number;
        max_retries?: number;
        timeout_ms?: number;
    };

    @Column({ default: true })
    is_active: boolean;

    @OneToMany(() => CategoryChannelConfig, config => config.channel)
    categoryConfigs: CategoryChannelConfig[];
}