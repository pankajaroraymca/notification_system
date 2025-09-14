import { BaseAttributeEntity } from 'src/common/entites/base.entity';
import { HospitalCategoryEnum } from 'src/common/enums/helper.enum';
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, Index, OneToMany, JoinColumn } from 'typeorm';
import { HospitalCategory } from './hospital-category';
import { User } from 'src/modules/users/entities/user.entity';

// Hospitals Entity
@Entity('hospitals')
@Index(['category_id', 'is_active'])
export class Hospital extends BaseAttributeEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ length: 100 })
    name: string;

    @Column()
    @Index()
    category_id: number;

    @ManyToOne(() => HospitalCategory, category => category.hospitals)
    @JoinColumn({ name: 'category_id' })
    category: HospitalCategory;

    @Column({ length: 255, nullable: true })
    address: string;

    @Column({ length: 50, nullable: true })
    city: string;

    @Column({ length: 50, nullable: true })
    state: string;

    @Column({ length: 10, nullable: true })
    pincode: string;

    @Column({ length: 15, nullable: true })
    contact_phone: string;

    @Column({ length: 100, nullable: true })
    contact_email: string;

    @Column({ default: true })
    @Index()
    is_active: boolean;

    @OneToMany(() => User, user => user.hospital)
    users: User[];
}