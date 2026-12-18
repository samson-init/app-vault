import type { WorkspaceRole } from '@/domain/entities/role.entity';

export const ADMIN_REPOSITORY = 'ADMIN_REPOSITORY';

export interface AdminOrganizationRecord {
  id: string;
  name: string;
  memberCount: number;
  createdAt: Date;
  status: 'active' | 'suspended';
}

export interface AdminOrganizationMemberRecord {
  userId: string;
  displayName: string | null;
  role: WorkspaceRole;
  status: 'active' | 'suspended';
  joinedAt: Date;
}

export interface AdminOrganizationDetailsRecord {
  organization: AdminOrganizationRecord;
  counts: {
    administrators: number;
    members: number;
    developers: number;
    environments: number;
    secrets: number;
  };
  metricsSource: 'client-reported';
  metricsUpdatedAt: Date | null;
  members: AdminOrganizationMemberRecord[];
}

export interface SystemAdministratorRecord {
  userId: string;
  username: string;
  assignedAt: Date;
  status: 'active';
}

export interface AuditLogRecord {
  id: string;
  workspaceId: string | null;
  userId: string | null;
  username: string;
  role: string;
  category: 'login' | 'activity';
  ipAddress: string;
  action: string;
  occurredAt: Date;
  device: string;
  outcome: 'success' | 'failure';
}

export type AuditLogInput = Omit<AuditLogRecord, 'id'>;

export interface AuditLogQuery {
  workspaceId?: string;
  category: 'login' | 'activity';
  from?: Date;
  to?: Date;
  offset: number;
  limit: number;
}

export interface LogRetentionRecord {
  scopeKey: string;
  workspaceId: string | null;
  enabled: boolean;
  retentionDays: number;
  updatedAt: Date;
}

export interface AdminRepository {
  listOrganizations(): Promise<AdminOrganizationRecord[]>;
  organizationExists(workspaceId: string): Promise<boolean>;
  getOrganizationDetails(
    workspaceId: string,
  ): Promise<AdminOrganizationDetailsRecord | null>;
  setOrganizationMemberStatus(
    workspaceId: string,
    userId: string,
    status: 'active' | 'suspended',
  ): Promise<'updated' | 'not-found' | 'owner-protected'>;
  removeOrganizationMember(
    workspaceId: string,
    userId: string,
  ): Promise<'removed' | 'not-found' | 'owner-protected'>;
  updateOrganizationMemberRole(
    workspaceId: string,
    userId: string,
    role: Exclude<WorkspaceRole, 'owner'>,
  ): Promise<'updated' | 'not-found' | 'owner-protected'>;
  saveOrganizationUsageReport(input: {
    workspaceId: string;
    userId: string;
    projectCount: number;
    environmentCount: number;
    secretCount: number;
  }): Promise<void>;
  listSystemAdministrators(): Promise<SystemAdministratorRecord[]>;
  listAuditLogs(
    query: AuditLogQuery,
  ): Promise<{ items: AuditLogRecord[]; total: number }>;
  writeAuditLog(input: AuditLogInput): Promise<void>;
  getLogRetention(scopeKey: string): Promise<LogRetentionRecord | null>;
  saveLogRetention(input: {
    scopeKey: string;
    workspaceId: string | null;
    enabled: boolean;
    retentionDays: number;
    updatedBy: string;
  }): Promise<LogRetentionRecord>;
  purgeExpiredAuditLogs(now: Date): Promise<void>;
  assignSystemAdministrator(
    email: string,
    assignedByUserId: string,
  ): Promise<
    | 'assigned'
    | 'not-found'
    | 'already-admin'
    | 'limit-reached'
    | 'has-workspace'
  >;
  revokeSystemAdministrator(
    userId: string,
    assignedByUserId: string,
  ): Promise<'revoked' | 'not-found' | 'not-admin' | 'last-admin'>;
  createResetChallenge(input: {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    now: Date;
    since: Date;
    maxRequests: number;
  }): Promise<boolean>;
  consumeResetChallenge(input: {
    userId: string;
    challengeId: string;
    tokenHash: string;
    now: Date;
    maxAttempts: number;
  }): Promise<boolean>;
}
