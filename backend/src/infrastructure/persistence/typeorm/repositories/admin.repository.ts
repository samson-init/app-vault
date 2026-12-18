import { Injectable } from '@nestjs/common';
import { DataSource, IsNull, LessThan, MoreThan } from 'typeorm';
import {
  MAX_ACTIVE_SYSTEM_ADMINISTRATORS,
  RESET_CHALLENGE_REQUEST_LOCK_ID,
  SYSTEM_ADMIN_ASSIGNMENT_LOCK_ID,
  SYSTEM_RETENTION_SCOPE_KEY,
} from '@/config/admin.constants';
import type {
  AdminRepository,
  AdminOrganizationRecord,
  AdminOrganizationDetailsRecord,
  AdminOrganizationMemberRecord,
  AuditLogInput,
  AuditLogQuery,
  AuditLogRecord,
  LogRetentionRecord,
  SystemAdministratorRecord,
} from '@/application/ports/admin.repository';
import type { WorkspaceRole } from '@/domain/entities/role.entity';
import {
  TypeOrmAuditLog,
  TypeOrmLogRetentionPolicy,
  TypeOrmUser,
  TypeOrmUserRoleAssignment,
  TypeOrmVaultPassphraseResetChallenge,
  TypeOrmVaultRecord,
  TypeOrmWorkspace,
  TypeOrmWorkspaceMember,
  TypeOrmWorkspaceProject,
  TypeOrmWorkspaceProjectMember,
  TypeOrmWorkspaceUsageReport,
  UserRole,
} from '../entities';

function getUsername(user: Pick<TypeOrmUser, 'displayName' | 'email'>): string {
  return user.displayName?.trim() || user.email.split('@', 1)[0] || 'User';
}

@Injectable()
export class TypeOrmAdminRepository implements AdminRepository {
  constructor(private readonly dataSource: DataSource) {}

  async listOrganizations(): Promise<AdminOrganizationRecord[]> {
    const records = await this.dataSource
      .getRepository(TypeOrmWorkspace)
      .createQueryBuilder('workspace')
      .leftJoin('workspace.owner', 'owner')
      .leftJoin('workspace.members', 'member')
      .select('workspace.id', 'id')
      .addSelect('workspace.name', 'name')
      .addSelect('workspace.createdAt', 'createdAt')
      .addSelect('owner.displayName', 'ownerName')
      .addSelect('owner.email', 'ownerEmail')
      .addSelect(
        "COUNT(DISTINCT CASE WHEN member.status = 'active' THEN member.id END)",
        'memberCount',
      )
      .groupBy('workspace.id')
      .addGroupBy('owner.displayName')
      .addGroupBy('owner.email')
      .orderBy('workspace.createdAt', 'DESC')
      .getRawMany<{
        id: string;
        name: string | null;
        createdAt: Date;
        ownerName: string | null;
        ownerEmail: string | null;
        memberCount: string;
      }>();

    return records.map((record) => {
      const ownerName =
        record.ownerName?.trim() ||
        record.ownerEmail?.split('@', 1)[0] ||
        'Workspace';
      return {
        id: record.id,
        name: record.name?.trim() || `${ownerName}'s workspace`,
        memberCount: Number(record.memberCount),
        createdAt: record.createdAt,
        status: 'active',
      };
    });
  }

  async listSystemAdministrators(): Promise<SystemAdministratorRecord[]> {
    const assignments = await this.dataSource
      .getRepository(TypeOrmUserRoleAssignment)
      .createQueryBuilder('assignment')
      .innerJoinAndSelect('assignment.user', 'user')
      .innerJoin('assignment.userRole', 'role', 'role.name = :roleName', {
        roleName: 'system_admin',
      })
      .where('assignment.scope = :scope', { scope: 'system' })
      .orderBy('assignment.assignedAt', 'ASC')
      .getMany();

    return assignments.map((assignment) => ({
      userId: assignment.user.id,
      username: getUsername(assignment.user),
      assignedAt: assignment.assignedAt,
      status: 'active',
    }));
  }

  organizationExists(workspaceId: string): Promise<boolean> {
    return this.dataSource
      .getRepository(TypeOrmWorkspace)
      .findOneBy({ id: workspaceId })
      .then((workspace) => workspace !== null);
  }

  async getOrganizationDetails(
    workspaceId: string,
  ): Promise<AdminOrganizationDetailsRecord | null> {
    const workspace = await this.dataSource
      .getRepository(TypeOrmWorkspace)
      .findOne({
        where: { id: workspaceId },
        relations: { owner: true },
      });
    if (!workspace) return null;

    const memberRows = await this.dataSource
      .getRepository(TypeOrmWorkspaceMember)
      .createQueryBuilder('membership')
      .innerJoin('membership.user', 'user')
      .innerJoin('membership.userRole', 'userRole')
      .select('membership.userId', 'userId')
      .addSelect('user.displayName', 'displayName')
      .addSelect('userRole.name', 'role')
      .addSelect('membership.status', 'status')
      .addSelect('membership.joinedAt', 'joinedAt')
      .where('membership.workspaceId = :workspaceId', { workspaceId })
      .orderBy('membership.joinedAt', 'ASC')
      .getRawMany<AdminOrganizationMemberRecord>();

    const members = memberRows.map((member) => ({
      ...member,
      displayName: member.displayName?.trim() || null,
    }));
    const active = members.filter((member) => member.status === 'active');
    const usage = await this.dataSource
      .getRepository(TypeOrmWorkspaceUsageReport)
      .createQueryBuilder('usage')
      .innerJoin(
        TypeOrmWorkspaceMember,
        'membership',
        'membership.workspace_id = usage.workspace_id AND membership.user_id = usage.user_id AND membership.status = :status',
        { status: 'active' },
      )
      .select('COALESCE(SUM(usage.projectCount), 0)', 'projects')
      .addSelect('COALESCE(SUM(usage.environmentCount), 0)', 'environments')
      .addSelect('COALESCE(SUM(usage.secretCount), 0)', 'secrets')
      .addSelect('MAX(usage.updatedAt)', 'updatedAt')
      .where('usage.workspaceId = :workspaceId', { workspaceId })
      .getRawOne<{
        projects: string;
        environments: string;
        secrets: string;
        updatedAt: Date | null;
      }>();

    const ownerName =
      workspace.owner.displayName?.trim() ||
      workspace.owner.email.split('@', 1)[0] ||
      'Workspace';
    const organization: AdminOrganizationRecord = {
      id: workspace.id,
      name: workspace.name?.trim() || `${ownerName}'s workspace`,
      memberCount: active.length,
      createdAt: workspace.createdAt,
      status: 'active',
    };

    return {
      organization,
      counts: {
        administrators: active.filter(
          (member) => member.role === 'admin' || member.role === 'owner',
        ).length,
        members: active.filter((member) => member.role === 'member').length,
        developers: active.filter((member) => member.role === 'developer')
          .length,
        environments: Number(usage?.environments ?? 0),
        secrets: Number(usage?.secrets ?? 0),
      },
      metricsSource: 'client-reported',
      metricsUpdatedAt: usage?.updatedAt ?? null,
      members,
    };
  }

  async setOrganizationMemberStatus(
    workspaceId: string,
    userId: string,
    status: 'active' | 'suspended',
  ): Promise<'updated' | 'not-found' | 'owner-protected'> {
    return this.dataSource.transaction(async (manager) => {
      const membership = await manager
        .getRepository(TypeOrmWorkspaceMember)
        .createQueryBuilder('membership')
        .innerJoinAndSelect('membership.userRole', 'userRole')
        .where('membership.workspaceId = :workspaceId', { workspaceId })
        .andWhere('membership.userId = :userId', { userId })
        .setLock('pessimistic_write')
        .getOne();
      if (!membership) return 'not-found';
      if (membership.role === 'owner') return 'owner-protected';
      membership.status = status;
      await manager.getRepository(TypeOrmWorkspaceMember).save(membership);
      return 'updated';
    });
  }

  async removeOrganizationMember(
    workspaceId: string,
    userId: string,
  ): Promise<'removed' | 'not-found' | 'owner-protected'> {
    return this.dataSource.transaction(async (manager) => {
      const memberships = manager.getRepository(TypeOrmWorkspaceMember);
      const membership = await memberships
        .createQueryBuilder('membership')
        .innerJoinAndSelect('membership.userRole', 'userRole')
        .where('membership.workspaceId = :workspaceId', { workspaceId })
        .andWhere('membership.userId = :userId', { userId })
        .setLock('pessimistic_write')
        .getOne();
      if (!membership) return 'not-found';
      if (membership.role === 'owner') return 'owner-protected';
      const projects = await manager
        .getRepository(TypeOrmWorkspaceProject)
        .find({
          where: { workspaceId },
          select: { id: true },
        });
      if (projects.length > 0) {
        await manager
          .getRepository(TypeOrmWorkspaceProjectMember)
          .createQueryBuilder()
          .softDelete()
          .where('"project_id" IN (:...projectIds)', {
            projectIds: projects.map((project) => project.id),
          })
          .andWhere('"user_id" = :userId', { userId })
          .execute();
      }
      await memberships.softRemove(membership);
      return 'removed';
    });
  }

  async updateOrganizationMemberRole(
    workspaceId: string,
    userId: string,
    role:
      'admin' | 'member' | 'developer' | 'product_owner' | 'product_manager',
  ): Promise<'updated' | 'not-found' | 'owner-protected'> {
    return this.dataSource.transaction(async (manager) => {
      const memberships = manager.getRepository(TypeOrmWorkspaceMember);
      const membership = await memberships
        .createQueryBuilder('membership')
        .innerJoinAndSelect('membership.userRole', 'userRole')
        .where('membership.workspaceId = :workspaceId', { workspaceId })
        .andWhere('membership.userId = :userId', { userId })
        .setLock('pessimistic_write')
        .getOne();
      if (!membership) return 'not-found';
      if (membership.role === 'owner') return 'owner-protected';
      const userRole = await manager.getRepository(UserRole).findOneBy({
        name: role,
        scope: 'workspace',
      });
      if (!userRole) throw new Error('WORKSPACE_ROLE_NOT_CONFIGURED');
      membership.userRoleId = userRole.id;
      membership.roleScope = 'workspace';
      membership.userRole = userRole;
      await memberships.save(membership);
      return 'updated';
    });
  }

  async saveOrganizationUsageReport(input: {
    workspaceId: string;
    userId: string;
    projectCount: number;
    environmentCount: number;
    secretCount: number;
  }): Promise<void> {
    await this.dataSource.getRepository(TypeOrmWorkspaceUsageReport).upsert(
      {
        ...input,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      ['workspaceId', 'userId'],
    );
  }

  async listAuditLogs(
    query: AuditLogQuery,
  ): Promise<{ items: AuditLogRecord[]; total: number }> {
    const builder = this.dataSource
      .getRepository(TypeOrmAuditLog)
      .createQueryBuilder('log')
      .where('log.category = :category', { category: query.category });
    if (query.workspaceId) {
      builder.andWhere('log.workspaceId = :workspaceId', {
        workspaceId: query.workspaceId,
      });
    }
    if (query.from) {
      builder.andWhere('log.occurredAt >= :from', { from: query.from });
    }
    if (query.to) {
      builder.andWhere('log.occurredAt <= :to', { to: query.to });
    }
    const [items, total] = await builder
      .orderBy('log.occurredAt', 'DESC')
      .skip(query.offset)
      .take(query.limit)
      .getManyAndCount();
    return { items, total };
  }

  async writeAuditLog(input: AuditLogInput): Promise<void> {
    const now = new Date();
    await this.dataSource.getRepository(TypeOrmAuditLog).save(
      this.dataSource.getRepository(TypeOrmAuditLog).create({
        ...input,
        createdAt: now,
        updatedAt: now,
      }),
    );
  }

  async getLogRetention(scopeKey: string): Promise<LogRetentionRecord | null> {
    const policy = await this.dataSource
      .getRepository(TypeOrmLogRetentionPolicy)
      .findOneBy({ scopeKey });
    return policy;
  }

  async saveLogRetention(input: {
    scopeKey: string;
    workspaceId: string | null;
    enabled: boolean;
    retentionDays: number;
    updatedBy: string;
  }): Promise<LogRetentionRecord> {
    return this.dataSource.transaction(async (manager) => {
      const policies = manager.getRepository(TypeOrmLogRetentionPolicy);
      const current = await policies.findOneBy({ scopeKey: input.scopeKey });
      const policy = current
        ? Object.assign(current, input)
        : policies.create(input);
      const saved = await policies.save(policy);
      return saved;
    });
  }

  async purgeExpiredAuditLogs(now: Date): Promise<void> {
    const policies = await this.dataSource
      .getRepository(TypeOrmLogRetentionPolicy)
      .find();
    const systemPolicy = policies.find(
      (policy) => policy.scopeKey === SYSTEM_RETENTION_SCOPE_KEY,
    );
    const workspaceOverrides = policies.filter(
      (policy) => policy.workspaceId && policy.enabled,
    );
    const logs = this.dataSource.getRepository(TypeOrmAuditLog);

    for (const policy of workspaceOverrides) {
      if (!policy.workspaceId) continue;
      const cutoff = new Date(
        now.getTime() - policy.retentionDays * 24 * 60 * 60 * 1000,
      );
      await logs.delete({
        workspaceId: policy.workspaceId,
        occurredAt: LessThan(cutoff),
      });
    }

    if (systemPolicy?.enabled) {
      const cutoff = new Date(
        now.getTime() - systemPolicy.retentionDays * 24 * 60 * 60 * 1000,
      );
      const builder = logs
        .createQueryBuilder()
        .delete()
        .where('"occurred_at" < :cutoff', { cutoff });
      if (workspaceOverrides.length > 0) {
        const workspaceIds = workspaceOverrides
          .map((policy) => policy.workspaceId)
          .filter((workspaceId): workspaceId is string => workspaceId !== null);
        builder.andWhere(
          '("workspace_id" IS NULL OR "workspace_id" NOT IN (:...workspaceIds))',
          { workspaceIds },
        );
      }
      await builder.execute();
    }
  }

  async assignSystemAdministrator(
    email: string,
    assignedByUserId: string,
  ): Promise<
    | 'assigned'
    | 'not-found'
    | 'already-admin'
    | 'limit-reached'
    | 'has-workspace'
  > {
    return this.dataSource.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock($1::bigint)', [
        SYSTEM_ADMIN_ASSIGNMENT_LOCK_ID,
      ]);
      const users = manager.getRepository(TypeOrmUser);
      const user = await users
        .createQueryBuilder('user')
        .where('user.email = :email', { email })
        .setLock('pessimistic_write')
        .getOne();
      if (!user) return 'not-found';
      const roles = manager.getRepository(UserRole);
      const adminRole = await roles.findOneBy({
        name: 'system_admin',
        scope: 'system',
      });
      const userRole = await roles.findOneBy({ name: 'user', scope: 'system' });
      if (!adminRole || !userRole)
        throw new Error('SYSTEM_ROLES_NOT_CONFIGURED');

      const assignments = manager.getRepository(TypeOrmUserRoleAssignment);
      const assignment = await assignments.findOneBy({ userId: user.id });
      if (assignment?.userRoleId === adminRole.id) return 'already-admin';
      const adminCount = await assignments
        .createQueryBuilder('assignment')
        .innerJoin('assignment.user', 'assignedUser')
        .where('assignment.userRoleId = :roleId', { roleId: adminRole.id })
        .andWhere('assignment.scope = :scope', { scope: 'system' })
        .andWhere('assignedUser.deletedAt IS NULL')
        .getCount();
      if (adminCount >= MAX_ACTIVE_SYSTEM_ADMINISTRATORS) {
        return 'limit-reached';
      }
      const hasWorkspaceMembership =
        (await manager
          .getRepository(TypeOrmWorkspaceMember)
          .countBy({ userId: user.id })) > 0;
      const ownsWorkspace = await manager
        .getRepository(TypeOrmWorkspace)
        .findOneBy({ owner: { id: user.id } });
      if (hasWorkspaceMembership || ownsWorkspace) return 'has-workspace';

      await assignments.save(
        assignments.create({
          userId: user.id,
          userRoleId: adminRole.id,
          userRole: adminRole,
          scope: 'system',
          assignedAt: new Date(),
          assignedByUserId,
        }),
      );
      return 'assigned';
    });
  }

  async revokeSystemAdministrator(
    userId: string,
    assignedByUserId: string,
  ): Promise<'revoked' | 'not-found' | 'not-admin' | 'last-admin'> {
    return this.dataSource.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock($1::bigint)', [
        SYSTEM_ADMIN_ASSIGNMENT_LOCK_ID,
      ]);
      const user = await manager
        .getRepository(TypeOrmUser)
        .createQueryBuilder('user')
        .where('user.id = :userId', { userId })
        .setLock('pessimistic_write')
        .getOne();
      if (!user) return 'not-found';
      const roles = manager.getRepository(UserRole);
      const adminRole = await roles.findOneBy({
        name: 'system_admin',
        scope: 'system',
      });
      const userRole = await roles.findOneBy({ name: 'user', scope: 'system' });
      if (!adminRole || !userRole)
        throw new Error('SYSTEM_ROLES_NOT_CONFIGURED');
      const assignments = manager.getRepository(TypeOrmUserRoleAssignment);
      const assignment = await assignments.findOneBy({ userId });
      if (assignment?.userRoleId !== adminRole.id) return 'not-admin';
      const adminCount = await assignments
        .createQueryBuilder('assignment')
        .innerJoin('assignment.user', 'assignedUser')
        .where('assignment.userRoleId = :roleId', { roleId: adminRole.id })
        .andWhere('assignment.scope = :scope', { scope: 'system' })
        .andWhere('assignedUser.deletedAt IS NULL')
        .getCount();
      if (adminCount <= 1) return 'last-admin';
      assignment.userRoleId = userRole.id;
      assignment.userRole = userRole;
      assignment.assignedAt = new Date();
      assignment.assignedByUserId = assignedByUserId;
      await assignments.save(assignment);

      const workspaceMemberships = manager.getRepository(
        TypeOrmWorkspaceMember,
      );
      const hasWorkspaceMembership =
        (await workspaceMemberships.countBy({ userId })) > 0;
      const workspaces = manager.getRepository(TypeOrmWorkspace);
      const ownedWorkspace = await workspaces.findOneBy({
        owner: { id: userId },
      });
      if (!hasWorkspaceMembership && !ownedWorkspace) {
        const ownerRole = await roles.findOneBy({
          name: 'owner',
          scope: 'workspace',
        });
        if (!ownerRole) throw new Error('WORKSPACE_OWNER_ROLE_NOT_CONFIGURED');

        const ownerName =
          user.displayName?.trim() || user.email.split('@', 1)[0] || 'Personal';
        const workspace = await workspaces.save(
          workspaces.create({ owner: user, name: `${ownerName} workspace` }),
        );
        await workspaceMemberships.save(
          workspaceMemberships.create({
            workspace,
            user,
            userRoleId: ownerRole.id,
            roleScope: 'workspace',
            userRole: ownerRole,
          }),
        );
      }

      return 'revoked';
    });
  }

  async createResetChallenge(input: {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    now: Date;
    since: Date;
    maxRequests: number;
  }): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock($1::bigint)', [
        RESET_CHALLENGE_REQUEST_LOCK_ID,
      ]);
      const challenges = manager.getRepository(
        TypeOrmVaultPassphraseResetChallenge,
      );
      const recentRequests = await challenges.count({
        where: { userId: input.userId, createdAt: MoreThan(input.since) },
      });
      if (recentRequests >= input.maxRequests) return false;
      await challenges.update(
        { userId: input.userId, consumedAt: IsNull() },
        { consumedAt: input.now },
      );
      await challenges.save(
        challenges.create({
          id: input.id,
          userId: input.userId,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
          attemptCount: 0,
          consumedAt: null,
        }),
      );
      return true;
    });
  }

  async consumeResetChallenge(input: {
    userId: string;
    challengeId: string;
    tokenHash: string;
    now: Date;
    maxAttempts: number;
  }): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      const challenges = manager.getRepository(
        TypeOrmVaultPassphraseResetChallenge,
      );
      const challenge = await challenges
        .createQueryBuilder('challenge')
        .where('challenge.id = :challengeId', {
          challengeId: input.challengeId,
        })
        .andWhere('challenge.userId = :userId', { userId: input.userId })
        .setLock('pessimistic_write')
        .getOne();
      if (
        !challenge ||
        challenge.consumedAt ||
        challenge.expiresAt <= input.now ||
        challenge.attemptCount >= input.maxAttempts
      ) {
        return false;
      }
      if (challenge.tokenHash !== input.tokenHash) {
        challenge.attemptCount += 1;
        await challenges.save(challenge);
        return false;
      }
      challenge.consumedAt = input.now;
      await challenges.save(challenge);
      await manager.getRepository(TypeOrmVaultRecord).delete({
        userId: input.userId,
      });
      return true;
    });
  }
}
