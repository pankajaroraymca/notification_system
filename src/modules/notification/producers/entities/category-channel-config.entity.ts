import { BaseAttributeEntity } from "src/common/entites/base.entity";
import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { NotificationChannel } from "./notification-channels.entity";
import { HospitalCategory } from "src/modules/hospital/entities/hospital-category";
import { CategoryChannelCredential } from "./creds.entity";

// Category-wise Channel Configuration
@Entity('category_channel_configs')
@Index(['category_id', 'channel_id'], { unique: true })
export class CategoryChannelConfig extends BaseAttributeEntity {

    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    category_id: number;

    @ManyToOne(() => HospitalCategory, category => category.channelConfigs)
    @JoinColumn({ name: 'category_id' })
    category: HospitalCategory;

    @Column()
    channel_id: number;

    @ManyToOne(() => NotificationChannel, channel => channel.categoryConfigs)
    @JoinColumn({ name: 'channel_id' })
    channel: NotificationChannel;

    @Column({ default: 1 })
    priority: number; // 1 = Primary, 2 = Fallback, etc.

    @Column({ nullable: true })
    daily_limit: number;

    @Column({ name: 'template_content', type: 'text', nullable: true })
    template_content: string;

    @Column({ default: true })
    is_active: boolean;

    @OneToMany(() => CategoryChannelCredential, credential => credential.categoryChannelConfig)
    credentials: CategoryChannelCredential[];
}