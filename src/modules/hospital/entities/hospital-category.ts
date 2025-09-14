
import { BaseAttributeEntity } from 'src/common/entites/base.entity';
import { HospitalCategoryEnum } from 'src/common/enums/helper.enum';
import { Entity, PrimaryGeneratedColumn, Column, OneToMany, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';
import { Hospital } from './hospital.entity';
import { CategoryChannelConfig } from 'src/modules/notification/producers/entities/category-channel-config.entity';

// Hospital Categories Entity
@Entity({ name: 'hospital_categories' })
export class HospitalCategory extends BaseAttributeEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: "enum", enum: HospitalCategoryEnum })
    @Index()
    name: HospitalCategoryEnum; // CENTRAL, STATE, PRIVATE

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({ default: true })
    is_active: boolean;

    @OneToMany(() => Hospital, hospital => hospital.category)
    hospitals: Hospital[];

    @OneToMany(() => CategoryChannelConfig, config => config.category)
    channelConfigs: CategoryChannelConfig[];
}