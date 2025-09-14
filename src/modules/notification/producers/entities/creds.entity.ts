import { BaseAttributeEntity } from "src/common/entites/base.entity";
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { CategoryChannelConfig } from "./category-channel-config.entity";

@Entity('category_channel_credentials')
export class CategoryChannelCredential extends BaseAttributeEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    category_channel_config_id: number;

    @ManyToOne(() => CategoryChannelConfig, config => config.credentials)
    @JoinColumn({ name: 'category_channel_config_id' })
    categoryChannelConfig: CategoryChannelConfig;

    @Column({ type: 'text', nullable: true })
    sid: string;

    @Column({ type: 'text', nullable: true })
    token: string;

    @Column({ type: 'timestamp', nullable: true })
    expires_at: Date;

    @Column({ type: 'varchar', nullable: true, length: 20 })
    from_number: string;

    @Column({ default: true })
    is_active: boolean;
}