import { BaseAttributeEntity } from "src/common/entites/base.entity";
import { Hospital } from "src/modules/hospital/entities/hospital.entity";
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

// Users Entity
@Entity('users')
@Index(['hospital_id'])
@Index(['phone', 'hospital_id'], { unique: true }) 
export class User extends BaseAttributeEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  hospital_id: number;

  @ManyToOne(() => Hospital, hospital => hospital.users)
  @JoinColumn({ name: 'hospital_id' })
  hospital: Hospital;

  @Column({ length: 100 })
  name: string;

  @Column({ length: 15, nullable: true })
  @Index()
  phone: string;

  @Column({ length: 100, nullable: true })
  @Index()
  email: string;

}