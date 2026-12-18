import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomInt, randomUUID } from 'node:crypto';
import { Inject } from '@nestjs/common';
import { CRYPTOGRAPHY } from '@/config/constant';
import {
  ADMIN_REPOSITORY,
  type AdminRepository,
  type AuditLogQuery,
} from '@/application/ports/admin.repository';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '@/application/ports/user.repository';
import {
  WORKSPACE_REPOSITORY,
  type WorkspaceRepository,
} from '@/application/ports/workspace.repository';
import type { Cryptography } from '@/application/ports/cryptography';
import { ResponseCode } from '@/application/response/response-code';
import { ResponseResult } from '@/application/response/response-result';
import {
  AUDIT_MAX_DATE_RANGE_MS,
  DEFAULT_RETENTION_DAYS,
  MAX_RETENTION_DAYS,
  RESET_CHALLENGE_MAX_ATTEMPTS,
  RESET_CHALLENGE_MAX_REQUESTS,
  RESET_CHALLENGE_TTL_MS,
  RESET_CHALLENGE_WINDOW_MS,
  AUDIT_RETENTION_CLEANUP_INTERVAL_MS,
  MAX_ORGANIZATION_USAGE_COUNT,
} from '@/config/admin.constants';

export interface AdminAuditFilters {
  category: 'login' | 'activity';
  from?: string;
  to?: string;
  page: number;
  pageSize: number;
}

export interface AuditRequestContext {
  ipAddress: string;
  device: string;
  action: string;
  outcome: 'success' | 'failure';
  workspaceId?: string;
}

@Injectable()
export class AdminService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AdminService.name);
  private cleanupTimer: NodeJS.Timeout | undefined;

  constructor(
    @Inject(ADMIN_REPOSITORY) private readonly admin: AdminRepository,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(WORKSPACE_REPOSITORY)
    private readonly workspaces: WorkspaceRepository,
    @Inject(CRYPTOGRAPHY) private readonly cryptography: Cryptography,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit(): void {
    void this.purgeExpiredLogs().catch((cause: unknown) => {
      this.logRetentionFailure(cause);
    });
    this.cleanupTimer = setInterval(() => {
      void this.purgeExpiredLogs().catch((cause: unknown) => {
        this.logRetentionFailure(cause);
      });
    }, AUDIT_RETENTION_CLEANUP_INTERVAL_MS);
    this.cleanupTimer.unref();
  }

  onModuleDestroy(): void {
    if (this.cleanupTimer) clearInterval(this.cleanupTimer);
  }

  async listOrganizations() {
    return ResponseResult.success({
      items: await this.admin.listOrganizations(),
    });
  }

  async listSystemAdministrators() {
    return ResponseResult.success({
      items: await this.admin.listSystemAdministrators(),
    });
  }

  async getOrganizationDetails(workspaceId: string) {
    const details = await this.admin.getOrganizationDetails(workspaceId);
    if (!details) {
      return ResponseResult.failed(
        ResponseCode.NOT_FOUND,
        'The requested organization was not found.',
      );
    }
    return ResponseResult.success(details);
  }

  async setOrganizationMemberStatus(
    actorId: string,
    currentPassword: string,
    workspaceId: string,
    userId: string,
    status: 'active' | 'suspended',
  ) {
    if (!(await this.verifyCurrentPassword(actorId, currentPassword))) {
      return ResponseResult.failed(
        ResponseCode.INVALID_CREDENTIALS,
        'Current account password is incorrect.',
      );
    }
    const result = await this.admin.setOrganizationMemberStatus(
      workspaceId,
      userId,
      status,
    );
    if (result === 'not-found') {
      return ResponseResult.failed(ResponseCode.NOT_FOUND, 'Member not found.');
    }
    if (result === 'owner-protected') {
      return ResponseResult.failed(
        ResponseCode.OPERATION_NOT_ALLOWED,
        'The organization owner cannot be suspended.',
      );
    }
    return ResponseResult.success(
      { userId, status },
      status === 'suspended'
        ? 'Member access suspended for this organization.'
        : 'Member access restored for this organization.',
      ResponseCode.UPDATED,
    );
  }

  async removeOrganizationMember(
    actorId: string,
    currentPassword: string,
    workspaceId: string,
    userId: string,
  ) {
    if (!(await this.verifyCurrentPassword(actorId, currentPassword))) {
      return ResponseResult.failed(
        ResponseCode.INVALID_CREDENTIALS,
        'Current account password is incorrect.',
      );
    }
    const result = await this.admin.removeOrganizationMember(
      workspaceId,
      userId,
    );
    if (result === 'not-found') {
      return ResponseResult.failed(ResponseCode.NOT_FOUND, 'Member not found.');
    }
    if (result === 'owner-protected') {
      return ResponseResult.failed(
        ResponseCode.OPERATION_NOT_ALLOWED,
        'The organization owner cannot be removed.',
      );
    }
    return ResponseResult.success(
      { userId, removed: true },
      'Member removed from this organization. Their account was not deleted.',
      ResponseCode.DELETED,
    );
  }

  async updateOrganizationMemberRole(
    actorId: string,
    currentPassword: string,
    workspaceId: string,
    userId: string,
    role:
      'admin' | 'member' | 'developer' | 'product_owner' | 'product_manager',
  ) {
    if (!(await this.verifyCurrentPassword(actorId, currentPassword))) {
      return ResponseResult.failed(
        ResponseCode.INVALID_CREDENTIALS,
        'Current account password is incorrect.',
      );
    }
    const result = await this.admin.updateOrganizationMemberRole(
      workspaceId,
      userId,
      role,
    );
    if (result === 'not-found') {
      return ResponseResult.failed(ResponseCode.NOT_FOUND, 'Member not found.');
    }
    if (result === 'owner-protected') {
      return ResponseResult.failed(
        ResponseCode.OPERATION_NOT_ALLOWED,
        'The organization owner role cannot be changed.',
      );
    }
    return ResponseResult.success(
      { userId, role },
      'Organization role updated.',
      ResponseCode.UPDATED,
    );
  }

  async saveOrganizationUsageReport(
    userId: string,
    input: {
      projectCount: number;
      environmentCount: number;
      secretCount: number;
    },
  ) {
    const membership = await this.workspaces.findPrimaryMembership(userId);
    if (!membership) {
      return ResponseResult.failed(
        ResponseCode.FORBIDDEN,
        'An active organization membership is required to report usage.',
      );
    }
    const counts = [
      input.projectCount,
      input.environmentCount,
      input.secretCount,
    ];
    if (
      counts.some(
        (count) =>
          !Number.isSafeInteger(count) ||
          count < 0 ||
          count > MAX_ORGANIZATION_USAGE_COUNT,
      )
    ) {
      return ResponseResult.failed(
        ResponseCode.VALIDATION_FAILED,
        `Usage totals must be whole numbers between 0 and ${MAX_ORGANIZATION_USAGE_COUNT}.`,
      );
    }
    await this.admin.saveOrganizationUsageReport({
      workspaceId: membership.workspaceId,
      userId,
      projectCount: input.projectCount,
      environmentCount: input.environmentCount,
      secretCount: input.secretCount,
    });
    return ResponseResult.success(
      { accepted: true },
      'Workspace usage totals updated.',
      ResponseCode.UPDATED,
    );
  }

  async listAuditLogs(filters: AdminAuditFilters, workspaceId?: string) {
    if (workspaceId && !(await this.admin.organizationExists(workspaceId))) {
      return ResponseResult.failed(
        ResponseCode.NOT_FOUND,
        'The requested workspace was not found.',
      );
    }
    const from = filters.from ? new Date(filters.from) : undefined;
    const to = filters.to ? new Date(filters.to) : undefined;
    if (
      (from && Number.isNaN(from.getTime())) ||
      (to && Number.isNaN(to.getTime())) ||
      (from && to && from > to)
    ) {
      return ResponseResult.failed(
        ResponseCode.VALIDATION_FAILED,
        'The audit date range is invalid.',
      );
    }
    const now = new Date();
    const rangeStart =
      from ??
      new Date((to?.getTime() ?? now.getTime()) - AUDIT_MAX_DATE_RANGE_MS);
    const rangeEnd = to ?? now;
    const hasDateFilter = from !== undefined || to !== undefined;
    if (
      hasDateFilter &&
      rangeEnd.getTime() - rangeStart.getTime() > AUDIT_MAX_DATE_RANGE_MS
    ) {
      return ResponseResult.failed(
        ResponseCode.VALIDATION_FAILED,
        'Audit date ranges cannot exceed one year.',
      );
    }

    await this.admin.purgeExpiredAuditLogs(new Date());
    const query: AuditLogQuery = {
      ...(workspaceId ? { workspaceId } : {}),
      category: filters.category,
      ...(hasDateFilter ? { from: rangeStart, to: rangeEnd } : {}),
      offset: (filters.page - 1) * filters.pageSize,
      limit: filters.pageSize,
    };
    const result = await this.admin.listAuditLogs(query);
    return ResponseResult.success({
      ...result,
      page: filters.page,
      pageSize: filters.pageSize,
    });
  }

  async getLogRetention(
    scopeKey: string,
    workspaceId: string | null,
    userId: string,
  ) {
    let policy = await this.admin.getLogRetention(scopeKey);
    if (!policy) {
      policy = await this.admin.saveLogRetention({
        scopeKey,
        workspaceId,
        enabled: false,
        retentionDays: DEFAULT_RETENTION_DAYS,
        updatedBy: userId,
      });
    }
    return ResponseResult.success({
      enabled: policy.enabled,
      retentionDays: policy.retentionDays,
      updatedAt: policy.updatedAt,
    });
  }

  async saveLogRetention(
    scopeKey: string,
    workspaceId: string | null,
    userId: string,
    input: { enabled: boolean; retentionDays: number },
  ) {
    if (
      !Number.isInteger(input.retentionDays) ||
      input.retentionDays < 1 ||
      input.retentionDays > MAX_RETENTION_DAYS
    ) {
      return ResponseResult.failed(
        ResponseCode.VALIDATION_FAILED,
        `Retention must be a whole number between 1 and ${MAX_RETENTION_DAYS} days.`,
      );
    }
    const policy = await this.admin.saveLogRetention({
      scopeKey,
      workspaceId,
      enabled: input.enabled,
      retentionDays: input.retentionDays,
      updatedBy: userId,
    });
    await this.admin.purgeExpiredAuditLogs(new Date());
    return ResponseResult.success(
      {
        enabled: policy.enabled,
        retentionDays: policy.retentionDays,
        updatedAt: policy.updatedAt,
      },
      'Log retention settings saved.',
      ResponseCode.UPDATED,
    );
  }

  async assignSystemAdministrator(
    actorId: string,
    currentPassword: string,
    email: string,
  ) {
    if (!(await this.verifyCurrentPassword(actorId, currentPassword))) {
      return ResponseResult.failed(
        ResponseCode.INVALID_CREDENTIALS,
        'Current account password is incorrect.',
      );
    }
    const result = await this.admin.assignSystemAdministrator(
      email.trim().toLowerCase(),
      actorId,
    );
    if (result === 'not-found') {
      return ResponseResult.failed(
        ResponseCode.NOT_FOUND,
        'No account exists for this address.',
      );
    }
    if (result === 'already-admin') {
      return ResponseResult.failed(
        ResponseCode.ALREADY_EXISTS,
        'This account is already a system administrator.',
      );
    }
    if (result === 'limit-reached') {
      return ResponseResult.failed(
        ResponseCode.OPERATION_NOT_ALLOWED,
        'The system already has the maximum of two active administrators.',
      );
    }
    if (result === 'has-workspace') {
      return ResponseResult.failed(
        ResponseCode.OPERATION_NOT_ALLOWED,
        'This account owns or belongs to a workspace. System administrators must use standalone accounts with no workspace membership.',
      );
    }
    return ResponseResult.success(
      { assigned: true },
      'System administrator access granted.',
      ResponseCode.CREATED,
    );
  }

  async revokeSystemAdministrator(
    actorId: string,
    currentPassword: string,
    userId: string,
  ) {
    if (!(await this.verifyCurrentPassword(actorId, currentPassword))) {
      return ResponseResult.failed(
        ResponseCode.INVALID_CREDENTIALS,
        'Current account password is incorrect.',
      );
    }
    if (actorId === userId) {
      return ResponseResult.failed(
        ResponseCode.OPERATION_NOT_ALLOWED,
        'Ask another system administrator to revoke your access.',
      );
    }
    const result = await this.admin.revokeSystemAdministrator(userId, actorId);
    if (result === 'not-found') {
      return ResponseResult.failed(
        ResponseCode.NOT_FOUND,
        'The account was not found.',
      );
    }
    if (result === 'not-admin') {
      return ResponseResult.failed(
        ResponseCode.OPERATION_NOT_ALLOWED,
        'The account is not a system administrator.',
      );
    }
    if (result === 'last-admin') {
      return ResponseResult.failed(
        ResponseCode.OPERATION_NOT_ALLOWED,
        'The final active system administrator cannot be removed.',
      );
    }
    return ResponseResult.success(
      { revoked: true },
      'System administrator access revoked.',
      ResponseCode.UPDATED,
    );
  }

  async requestVaultPassphraseReset(userId: string, accountPassword: string) {
    const user = await this.users.findByIdWithPassword(userId);
    if (
      !user ||
      !(await this.cryptography.verifyPassword(
        accountPassword,
        user.passwordHash,
      ))
    ) {
      return ResponseResult.failed(
        ResponseCode.INVALID_CREDENTIALS,
        'Account password is incorrect.',
      );
    }

    const now = new Date();
    const challengeId = randomUUID();
    const verificationCode = String(randomInt(100_000, 1_000_000));
    const created = await this.admin.createResetChallenge({
      id: challengeId,
      userId,
      tokenHash: this.cryptography.hashToken(verificationCode),
      expiresAt: new Date(now.getTime() + RESET_CHALLENGE_TTL_MS),
      now,
      since: new Date(now.getTime() - RESET_CHALLENGE_WINDOW_MS),
      maxRequests: RESET_CHALLENGE_MAX_REQUESTS,
    });
    if (!created) {
      return ResponseResult.failed(
        ResponseCode.OPERATION_NOT_ALLOWED,
        'Too many reset attempts. Try again later.',
      );
    }

    if (
      this.configService.get<string>('NODE_ENV', 'development') !== 'production'
    ) {
      this.logger.warn(
        `Development-only vault reset code for user ${userId}, challenge ${challengeId}: ${verificationCode}`,
      );
    }
    return ResponseResult.success(
      {
        challengeId,
        expiresAt: new Date(now.getTime() + RESET_CHALLENGE_TTL_MS),
      },
      'A one-time reset code was created.',
      ResponseCode.CREATED,
    );
  }

  async confirmVaultPassphraseReset(
    userId: string,
    challengeId: string,
    verificationCode: string,
  ) {
    const authorized = await this.admin.consumeResetChallenge({
      userId,
      challengeId,
      tokenHash: this.cryptography.hashToken(verificationCode),
      now: new Date(),
      maxAttempts: RESET_CHALLENGE_MAX_ATTEMPTS,
    });
    if (!authorized) {
      return ResponseResult.failed(
        ResponseCode.INVALID_FORMAT,
        'The reset code is invalid, expired, or already used.',
      );
    }
    return ResponseResult.success(
      { resetAuthorized: true },
      'The encrypted server-side vault was removed. Create a new vault passphrase.',
      ResponseCode.UPDATED,
    );
  }

  async recordLogin(input: {
    userId: string | null;
    email: string;
    successful: boolean;
    ipAddress: string;
    device: string;
  }): Promise<void> {
    const user = input.userId
      ? await this.users.findById(input.userId)
      : await this.users.findByEmail(input.email.trim().toLowerCase());
    const membership = user
      ? await this.workspaces.findPrimaryMembership(user.id)
      : null;
    await this.admin.writeAuditLog({
      workspaceId: membership?.workspaceId ?? null,
      userId: user?.id ?? null,
      username: user ? this.usernameFor(user) : 'Unknown user',
      role: user
        ? user.systemRole === 'system_admin'
          ? 'system_admin'
          : (membership?.role ?? 'user')
        : 'anonymous',
      category: 'login',
      ipAddress: input.ipAddress.slice(0, 64),
      action: input.successful ? 'Sign in' : 'Sign-in failed',
      occurredAt: new Date(),
      device: input.device.slice(0, 512),
      outcome: input.successful ? 'success' : 'failure',
    });
  }

  async recordActivity(
    userId: string,
    context: AuditRequestContext,
  ): Promise<void> {
    const user = await this.users.findById(userId);
    if (!user) return;
    const membership = await this.workspaces.findPrimaryMembership(userId);
    const workspaceId = context.workspaceId ?? membership?.workspaceId ?? null;
    await this.admin.writeAuditLog({
      workspaceId,
      userId,
      username: this.usernameFor(user),
      role:
        user.systemRole === 'system_admin'
          ? 'system_admin'
          : (membership?.role ?? 'user'),
      category: 'activity',
      ipAddress: context.ipAddress.slice(0, 64),
      action: context.action.slice(0, 512),
      occurredAt: new Date(),
      device: context.device.slice(0, 512),
      outcome: context.outcome,
    });
  }

  private usernameFor(user: {
    displayName: string | null;
    email: string;
  }): string {
    return user.displayName?.trim() || user.email.split('@', 1)[0] || 'User';
  }

  private async verifyCurrentPassword(
    userId: string,
    password: string,
  ): Promise<boolean> {
    if (!password) return false;
    const user = await this.users.findByIdWithPassword(userId);
    return (
      user !== null &&
      (await this.cryptography.verifyPassword(password, user.passwordHash))
    );
  }

  private async purgeExpiredLogs(): Promise<void> {
    await this.admin.purgeExpiredAuditLogs(new Date());
  }

  private logRetentionFailure(cause: unknown): void {
    this.logger.error(
      'Could not apply audit log retention cleanup.',
      cause instanceof Error ? cause.stack : undefined,
    );
  }
}
