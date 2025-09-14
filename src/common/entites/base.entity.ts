import {
    BaseEntity,
    CreateDateColumn,
    DeleteDateColumn,
    Index,
    UpdateDateColumn,
    VersionColumn,
  } from 'typeorm';
  
  export abstract class BaseAttributeEntity extends BaseEntity {
  
    @CreateDateColumn({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
    created_at: Date;
  
    @UpdateDateColumn({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
    updated_at: Date;
  
    @VersionColumn({ nullable: true, default: 1 })
    version: number
  
    @DeleteDateColumn()
    @Index()
    deleted_at: Date;
  }