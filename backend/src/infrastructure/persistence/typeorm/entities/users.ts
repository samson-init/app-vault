import {
  Check,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryColumn,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';

@Entity('users')
export class TypeOrmUser {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ unique: true, length: 320 }) email!: string;
  @Column({
    name: 'display_name',
    type: 'varchar',
    length: 128,
    nullable: true,
  })
  displayName!: string | null;
  @Column({ name: 'password_hash', select: false }) passwordHash!: string;
  @Column({ name: 'email_verified', default: false }) emailVerified!: boolean;
  @Column({
    name: 'email_verification_hash',
    type: 'varchar',
    nullable: true,
    select: false,
  })
  emailVerificationHash!: string | null;
  @Column({
    name: 'email_verification_expires_at',
    type: 'timestamptz',
    nullable: true,
    select: false,
  })
  emailVerificationExpiresAt!: Date | null;
  @Column({ name: 'must_change_password', default: false })
  mustChangePassword!: boolean;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
  @OneToOne(() => TypeOrmUserSettings, (settings) => settings.user)
  settings?: Relation<TypeOrmUserSettings>;
  @OneToOne(() => TypeOrmUserRoleAssignment, (assignment) => assignment.user)
  roleAssignment?: Relation<TypeOrmUserRoleAssignment>;

  get storageMode(): 'local' | 'cloud' | 'hybrid' | null {
    return this.settings?.storageMode ?? null;
  }

  get systemRole(): 'user' | 'system_admin' {
    return this.roleAssignment?.userRole?.name === 'system_admin'
      ? 'system_admin'
      : 'user';
  }
}

@Entity('user_settings')
export class TypeOrmUserSettings {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' }) userId!: string;
  @OneToOne(() => TypeOrmUser, (user) => user.settings, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user!: Relation<TypeOrmUser>;
  @Column({
    name: 'storage_mode',
    type: 'varchar',
    length: 16,
    nullable: true,
  })
  storageMode!: 'local' | 'cloud' | 'hybrid' | null;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}

@Entity('user_roles')
@Unique('UQ_user_roles_id_scope', ['id', 'scope'])
export class UserRole {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'name', type: 'varchar', length: 100 }) name!: string;
  @Column({ name: 'description', type: 'varchar', length: 256 })
  description!: string;
  @Column({ type: 'varchar', length: 16 }) scope!: 'system' | 'workspace';
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}

@Entity('user_role_assignments')
@Index('IDX_user_role_assignments_role_scope', ['userRoleId', 'scope'])
@Check('CHK_user_role_assignments_scope', `"scope" = 'system'`)
export class TypeOrmUserRoleAssignment {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' }) userId!: string;
  @OneToOne(() => TypeOrmUser, (user) => user.roleAssignment, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user!: Relation<TypeOrmUser>;
  @Column({ name: 'user_role_id', type: 'uuid' }) userRoleId!: string;
  @ManyToOne(() => UserRole, { onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'user_role_id', referencedColumnName: 'id' },
    { name: 'scope', referencedColumnName: 'scope' },
  ])
  userRole!: Relation<UserRole>;
  @Column({ type: 'varchar', length: 16, default: 'system' })
  scope!: 'system';
  @Column({ name: 'assigned_at', type: 'timestamptz' })
  assignedAt!: Date;
  @Column({ name: 'assigned_by_user_id', type: 'uuid', nullable: true })
  assignedByUserId!: string | null;
  @ManyToOne(() => TypeOrmUser, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assigned_by_user_id' })
  assignedBy!: Relation<TypeOrmUser> | null;
}
