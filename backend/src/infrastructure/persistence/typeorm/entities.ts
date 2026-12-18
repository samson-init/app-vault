import {
  Check,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { TypeOrmUser, UserRole } from './entities/users';
export {
  TypeOrmUser,
  TypeOrmUserRoleAssignment,
  TypeOrmUserSettings,
  UserRole,
} from './entities/users';
import type {
  EncryptedVaultEnvelope,
  ProjectVaultCollection,
} from '@/domain/entities/vault.entity';

@Entity('vault_records')
export class TypeOrmVaultRecord {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @OneToOne(() => TypeOrmUser, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: TypeOrmUser;
  @Column({ name: 'user_id', type: 'uuid' }) userId!: string;
  @Column({ type: 'jsonb' }) envelope!:
    EncryptedVaultEnvelope | ProjectVaultCollection;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}

@Entity('workspaces')
export class TypeOrmWorkspace {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'varchar', length: 120, nullable: true }) name!:
    string | null;
  @ManyToOne(() => TypeOrmUser, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner!: TypeOrmUser;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
  @OneToMany(() => TypeOrmWorkspaceMember, (membership) => membership.workspace)
  members!: TypeOrmWorkspaceMember[];
  @OneToMany(
    () => TypeOrmWorkspaceInvitation,
    (invitation) => invitation.workspace,
  )
  invitations!: TypeOrmWorkspaceInvitation[];
  @OneToMany(() => TypeOrmWorkspaceProject, (project) => project.workspace)
  projects!: TypeOrmWorkspaceProject[];
}

@Entity('workspace_members')
@Unique(['workspaceId', 'userId'])
@Index('IDX_workspace_members_user_role', ['userRoleId'])
@Check('CHK_workspace_members_role_scope', `"role_scope" = 'workspace'`)
export class TypeOrmWorkspaceMember {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @ManyToOne(() => TypeOrmWorkspace, (workspace) => workspace.members, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'workspace_id' })
  workspace!: TypeOrmWorkspace;
  @Column({ name: 'workspace_id', type: 'uuid' }) workspaceId!: string;
  @ManyToOne(() => TypeOrmUser, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: TypeOrmUser;
  @Column({ name: 'user_id', type: 'uuid' }) userId!: string;
  @CreateDateColumn({ name: 'joined_at', type: 'timestamptz' }) joinedAt!: Date;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
  @Column({ name: 'user_role_id', type: 'uuid' }) userRoleId!: string;
  @Column({
    name: 'role_scope',
    type: 'varchar',
    length: 16,
    default: 'workspace',
  })
  roleScope!: 'workspace';
  @ManyToOne(() => UserRole, { onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'user_role_id', referencedColumnName: 'id' },
    { name: 'role_scope', referencedColumnName: 'scope' },
  ])
  userRole!: Relation<UserRole>;
  get roleId(): string {
    return this.userRoleId;
  }
  get role():
    | 'owner'
    | 'admin'
    | 'member'
    | 'developer'
    | 'product_owner'
    | 'product_manager' {
    return this.userRole.name as
      | 'owner'
      | 'admin'
      | 'member'
      | 'developer'
      | 'product_owner'
      | 'product_manager';
  }
  @Column({ type: 'varchar', length: 16, default: 'active' }) status!:
    'active' | 'suspended';
}

@Entity('workspace_invitations')
@Index('IDX_workspace_invitations_user_role', ['userRoleId'])
@Check('CHK_workspace_invitations_role_scope', `"role_scope" = 'workspace'`)
export class TypeOrmWorkspaceInvitation {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @ManyToOne(() => TypeOrmWorkspace, (workspace) => workspace.invitations, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'workspace_id' })
  workspace!: TypeOrmWorkspace;
  @Column({ name: 'workspace_id', type: 'uuid' }) workspaceId!: string;
  @Column({ name: 'project_id', type: 'uuid', nullable: true })
  projectId!: string | null;
  @Column({ name: 'user_role_id', type: 'uuid' }) userRoleId!: string;
  @Column({
    name: 'role_scope',
    type: 'varchar',
    length: 16,
    default: 'workspace',
  })
  roleScope!: 'workspace';
  @ManyToOne(() => UserRole, { onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'user_role_id', referencedColumnName: 'id' },
    { name: 'role_scope', referencedColumnName: 'scope' },
  ])
  userRole!: Relation<UserRole>;
  get roleId(): string {
    return this.userRoleId;
  }
  get role():
    | 'owner'
    | 'admin'
    | 'member'
    | 'developer'
    | 'product_owner'
    | 'product_manager' {
    return this.userRole.name as
      | 'owner'
      | 'admin'
      | 'member'
      | 'developer'
      | 'product_owner'
      | 'product_manager';
  }
  @ManyToOne(() => TypeOrmUser, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'invited_by' })
  invitedBy!: TypeOrmUser;
  @Column({ name: 'invited_by', type: 'uuid' }) invitedById!: string;
  @Column({ length: 320 }) email!: string;
  @Column({ name: 'token_hash', unique: true }) tokenHash!: string;
  @Column({ type: 'varchar', length: 16, default: 'pending' }) status!:
    'pending' | 'accepted' | 'revoked';
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
  @Column({ name: 'expires_at', type: 'timestamptz' }) expiresAt!: Date;
  @Column({ name: 'accepted_at', type: 'timestamptz', nullable: true })
  acceptedAt!: Date | null;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}

@Entity('workspace_projects')
export class TypeOrmWorkspaceProject {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @ManyToOne(() => TypeOrmWorkspace, (workspace) => workspace.projects, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'workspace_id' })
  workspace!: TypeOrmWorkspace;
  @Column({ name: 'workspace_id', type: 'uuid' }) workspaceId!: string;
  @Column({ name: 'owner_id', type: 'uuid' }) ownerId!: string;
  @Column({ type: 'varchar', length: 120 }) name!: string;
  @Column({ type: 'jsonb' }) envelope!: EncryptedVaultEnvelope;
  @Column({ name: 'storage_mode', type: 'varchar', length: 16 })
  storageMode!: 'cloud' | 'hybrid';
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
  @OneToMany(
    () => TypeOrmWorkspaceProjectMember,
    (membership) => membership.project,
  )
  members!: TypeOrmWorkspaceProjectMember[];
}

@Entity('workspace_project_members')
@Unique(['projectId', 'userId'])
export class TypeOrmWorkspaceProjectMember {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @ManyToOne(() => TypeOrmWorkspaceProject, (project) => project.members, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'project_id' })
  project!: TypeOrmWorkspaceProject;
  @Column({ name: 'project_id', type: 'uuid' }) projectId!: string;
  @ManyToOne(() => TypeOrmUser, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: TypeOrmUser;
  @Column({ name: 'user_id', type: 'uuid' }) userId!: string;
  @CreateDateColumn({ name: 'joined_at', type: 'timestamptz' })
  joinedAt!: Date;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}

@Entity('audit_logs')
export class TypeOrmAuditLog {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'workspace_id', type: 'uuid', nullable: true })
  workspaceId!: string | null;
  @Column({ name: 'user_id', type: 'uuid', nullable: true }) userId!:
    string | null;
  @Column({ type: 'varchar', length: 128 }) username!: string;
  @Column({ type: 'varchar', length: 32 }) role!: string;
  @Column({ type: 'varchar', length: 16 }) category!: 'login' | 'activity';
  @Column({ name: 'ip_address', type: 'varchar', length: 64 })
  ipAddress!: string;
  @Column({ type: 'varchar', length: 512 }) action!: string;
  @CreateDateColumn({ name: 'occurred_at', type: 'timestamptz' })
  occurredAt!: Date;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
  @Column({ type: 'varchar', length: 512 }) device!: string;
  @Column({ type: 'varchar', length: 16 }) outcome!: 'success' | 'failure';
}

@Entity('log_retention_policies')
export class TypeOrmLogRetentionPolicy {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'scope_key', type: 'varchar', length: 64, unique: true })
  scopeKey!: string;
  @Column({ name: 'workspace_id', type: 'uuid', nullable: true })
  workspaceId!: string | null;
  @Column({ type: 'boolean', default: false }) enabled!: boolean;
  @Column({ name: 'retention_days', type: 'integer', default: 90 })
  retentionDays!: number;
  @Column({ name: 'updated_by', type: 'uuid', nullable: true })
  updatedBy!: string | null;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}

@Entity('vault_passphrase_reset_challenges')
export class TypeOrmVaultPassphraseResetChallenge {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'user_id', type: 'uuid' }) userId!: string;
  @Column({ name: 'token_hash', type: 'varchar', length: 64 })
  tokenHash!: string;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
  @Column({ name: 'expires_at', type: 'timestamptz' }) expiresAt!: Date;
  @Column({ name: 'attempt_count', type: 'integer', default: 0 })
  attemptCount!: number;
  @Column({ name: 'consumed_at', type: 'timestamptz', nullable: true })
  consumedAt!: Date | null;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}

@Entity('workspace_usage_reports')
@Unique(['workspaceId', 'userId'])
export class TypeOrmWorkspaceUsageReport {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'workspace_id', type: 'uuid' }) workspaceId!: string;
  @Column({ name: 'user_id', type: 'uuid' }) userId!: string;
  @Column({ name: 'project_count', type: 'integer', default: 0 })
  projectCount!: number;
  @Column({ name: 'environment_count', type: 'integer', default: 0 })
  environmentCount!: number;
  @Column({ name: 'secret_count', type: 'integer', default: 0 })
  secretCount!: number;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}
