import { Injectable } from '@nestjs/common';
import { DataSource, MoreThan } from 'typeorm';
import type {
  WorkspaceInvitationRecord,
  WorkspaceMemberRecord,
  WorkspaceRecord,
  SharedProjectRecord,
  WorkspaceRepository,
} from '@/application/ports/workspace.repository';
import type { UserRecord } from '@/application/ports/user.repository';
import type { EncryptedVaultEnvelope } from '@/domain/entities/vault.entity';
import type { WorkspaceRole } from '@/domain/entities/role.entity';
import {
  TypeOrmUser,
  TypeOrmUserRoleAssignment,
  TypeOrmWorkspace,
  TypeOrmWorkspaceInvitation,
  TypeOrmWorkspaceMember,
  TypeOrmWorkspaceProject,
  TypeOrmWorkspaceProjectMember,
} from '../entities';

@Injectable()
export class TypeOrmWorkspaceRepository implements WorkspaceRepository {
  constructor(private readonly dataSource: DataSource) {}

  async findOwnedWorkspace(ownerId: string): Promise<WorkspaceRecord | null> {
    const workspace = await this.dataSource
      .getRepository(TypeOrmWorkspace)
      .findOneBy({ owner: { id: ownerId } });
    return workspace
      ? {
          id: workspace.id,
          name: workspace.name,
          createdAt: workspace.createdAt,
        }
      : null;
  }
  async findPrimaryMembership(
    userId: string,
  ): Promise<WorkspaceMemberRecord | null> {
    const membership = await this.dataSource
      .getRepository(TypeOrmWorkspaceMember)
      .createQueryBuilder('membership')
      .leftJoinAndSelect('membership.userRole', 'userRole')
      .where('membership.userId = :userId', { userId })
      .andWhere('membership.status = :status', { status: 'active' })
      .orderBy('membership.joinedAt', 'DESC')
      .addOrderBy('membership.id', 'DESC')
      .getOne();
    return membership;
  }
  async findMembershipRole(userId: string): Promise<WorkspaceRole | null> {
    const membership = await this.dataSource
      .getRepository(TypeOrmWorkspaceMember)
      .createQueryBuilder('membership')
      .leftJoinAndSelect('membership.userRole', 'userRole')
      .where('membership.userId = :userId', { userId })
      .andWhere('membership.status = :status', { status: 'active' })
      .orderBy('membership.joinedAt', 'DESC')
      .addOrderBy('membership.id', 'DESC')
      .getOne();
    return membership?.role ?? null;
  }
  async countJoinedMembers(workspaceId: string): Promise<number> {
    return this.dataSource
      .getRepository(TypeOrmWorkspaceMember)
      .count({ where: { workspaceId, status: 'active' } });
  }
  async countPendingInvitations(
    workspaceId: string,
    now: Date,
  ): Promise<number> {
    return this.dataSource.getRepository(TypeOrmWorkspaceInvitation).count({
      where: { workspaceId, status: 'pending', expiresAt: MoreThan(now) },
    });
  }
  async countInvitations(workspaceId: string): Promise<number> {
    return this.dataSource
      .getRepository(TypeOrmWorkspaceInvitation)
      .count({ where: { workspaceId } });
  }
  async findMember(
    workspaceId: string,
    email: string,
  ): Promise<WorkspaceMemberRecord | null> {
    const member = await this.dataSource
      .getRepository(TypeOrmWorkspaceMember)
      .findOne({
        where: { workspace: { id: workspaceId }, user: { email } },
        relations: { userRole: true },
      });
    return member;
  }
  async findMemberByUserId(
    workspaceId: string,
    userId: string,
  ): Promise<WorkspaceMemberRecord | null> {
    const member = await this.dataSource
      .getRepository(TypeOrmWorkspaceMember)
      .findOne({
        where: { workspace: { id: workspaceId }, user: { id: userId } },
        relations: { userRole: true },
      });
    return member;
  }
  async findInvitedUser(email: string): Promise<UserRecord | null> {
    return this.dataSource.getRepository(TypeOrmUser).findOneBy({ email });
  }
  async findPendingInvitation(
    workspaceId: string,
    email: string,
    now: Date,
  ): Promise<WorkspaceInvitationRecord | null> {
    const invitation = await this.dataSource
      .getRepository(TypeOrmWorkspaceInvitation)
      .findOne({
        where: {
          workspaceId,
          email,
          status: 'pending',
          expiresAt: MoreThan(now),
        },
      });
    return invitation;
  }
  async findPendingInvitationByToken(
    tokenHash: string,
    now: Date,
  ): Promise<WorkspaceInvitationRecord | null> {
    const invitation = await this.dataSource
      .getRepository(TypeOrmWorkspaceInvitation)
      .findOne({
        where: {
          tokenHash,
          status: 'pending',
          expiresAt: MoreThan(now),
        },
      });
    return invitation;
  }
  async createInvitation(
    input: Omit<
      WorkspaceInvitationRecord,
      'id' | 'createdAt' | 'acceptedAt'
    > & { acceptedAt: null },
  ): Promise<WorkspaceInvitationRecord> {
    const invitations = this.dataSource.getRepository(
      TypeOrmWorkspaceInvitation,
    );
    const { roleId, ...invitation } = input;
    return invitations.save(
      invitations.create({
        ...invitation,
        userRoleId: roleId,
        roleScope: 'workspace',
      }),
    );
  }
  async createProjectInvitation(input: {
    workspaceId: string;
    projectId: string;
    ownerId: string;
    projectName: string;
    envelope: EncryptedVaultEnvelope;
    storageMode: 'cloud' | 'hybrid';
    userId: string;
    invitation: Omit<
      WorkspaceInvitationRecord,
      'id' | 'createdAt' | 'acceptedAt'
    > & { acceptedAt: null };
  }): Promise<WorkspaceInvitationRecord> {
    return this.dataSource.transaction(async (manager) => {
      const projects = manager.getRepository(TypeOrmWorkspaceProject);
      let project = await projects.findOne({
        where: { id: input.projectId },
        lock: { mode: 'pessimistic_write' },
      });
      if (project && project.workspaceId !== input.workspaceId) {
        throw new Error('PROJECT_ALREADY_SHARED');
      }
      if (project) {
        project.name = input.projectName;
        project.envelope = input.envelope;
        project.storageMode = input.storageMode;
      } else {
        project = projects.create({
          id: input.projectId,
          workspaceId: input.workspaceId,
          ownerId: input.ownerId,
          name: input.projectName,
          envelope: input.envelope,
          storageMode: input.storageMode,
        });
      }
      project = await projects.save(project);
      const projectMembers = manager.getRepository(
        TypeOrmWorkspaceProjectMember,
      );
      const existingMember = await projectMembers.findOneBy({
        projectId: project.id,
        userId: input.userId,
      });
      if (!existingMember) {
        await projectMembers.save(
          projectMembers.create({
            projectId: project.id,
            userId: input.userId,
            createdAt: new Date(),
            joinedAt: new Date(),
            updatedAt: new Date(),
          }),
        );
      }
      const invitations = manager.getRepository(TypeOrmWorkspaceInvitation);
      const { roleId, ...invitation } = input.invitation;
      return invitations.save(
        invitations.create({
          ...invitation,
          userRoleId: roleId,
          roleScope: 'workspace',
          projectId: input.projectId,
        }),
      );
    });
  }
  async acceptInvitation(
    tokenHash: string,
    email: string,
    userId: string,
    now: Date,
  ): Promise<WorkspaceMemberRecord | null> {
    return this.dataSource.transaction(async (manager) => {
      const invitations = manager.getRepository(TypeOrmWorkspaceInvitation);
      const invitation = await invitations
        .createQueryBuilder('invitation')
        .leftJoinAndSelect('invitation.userRole', 'userRole')
        .where('invitation.tokenHash = :tokenHash', { tokenHash })
        .andWhere('invitation.email = :email', { email })
        .andWhere('invitation.status = :status', { status: 'pending' })
        .andWhere('invitation.expiresAt > :now', { now })
        .setLock('pessimistic_write')
        .getOne();
      if (!invitation) return null;

      const users = manager.getRepository(TypeOrmUser);
      const user = await users
        .createQueryBuilder('user')
        .where('user.id = :userId AND user.email = :email', { userId, email })
        .setLock('pessimistic_write')
        .getOne();
      if (!user) return null;

      const roleAssignment = await manager
        .getRepository(TypeOrmUserRoleAssignment)
        .findOne({
          where: { userId: user.id },
          relations: { userRole: true },
        });
      if (roleAssignment?.userRole.name === 'system_admin') return null;

      const workspace = await manager
        .getRepository(TypeOrmWorkspace)
        .findOneBy({ id: invitation.workspaceId });
      if (!workspace) return null;

      const memberships = manager.getRepository(TypeOrmWorkspaceMember);
      const existing = await memberships.findOneBy({
        workspaceId: workspace.id,
        userId: user.id,
      });
      const membership =
        existing ??
        (await memberships.save(
          memberships.create({
            workspace,
            user,
            userRoleId: invitation.userRoleId,
            roleScope: 'workspace',
            userRole: invitation.userRole,
          }),
        ));
      if (existing && existing.userRoleId !== invitation.userRoleId) {
        existing.userRoleId = invitation.userRoleId;
        existing.roleScope = 'workspace';
        existing.userRole = invitation.userRole;
        await memberships.save(existing);
      }
      if (invitation.projectId) {
        const project = await manager
          .getRepository(TypeOrmWorkspaceProject)
          .findOneBy({ id: invitation.projectId, workspaceId: workspace.id });
        if (!project) return null;
        const projectMembers = manager.getRepository(
          TypeOrmWorkspaceProjectMember,
        );
        const existingProjectMember = await projectMembers.findOneBy({
          projectId: project.id,
          userId: user.id,
        });
        if (!existingProjectMember) {
          await projectMembers.save(projectMembers.create({ project, user }));
        }
      }
      invitation.status = 'accepted';
      invitation.acceptedAt = now;
      await invitations.save(invitation);
      return membership;
    });
  }
  async listMembers(workspaceId: string): Promise<WorkspaceMemberRecord[]> {
    const members = await this.dataSource
      .getRepository(TypeOrmWorkspaceMember)
      .find({
        where: { workspace: { id: workspaceId }, status: 'active' },
        relations: { user: true, userRole: true },
        order: { joinedAt: 'ASC' },
      });
    return members;
  }
  async listPendingInvitations(
    workspaceId: string,
  ): Promise<WorkspaceInvitationRecord[]> {
    const invitations = await this.dataSource
      .getRepository(TypeOrmWorkspaceInvitation)
      .find({
        where: { workspaceId, status: 'pending' },
        relations: { userRole: true },
        order: { createdAt: 'DESC' },
      });
    return invitations;
  }
  async findSharedProject(
    projectId: string,
    userId: string,
  ): Promise<SharedProjectRecord | null> {
    const project = await this.dataSource
      .getRepository(TypeOrmWorkspaceProject)
      .createQueryBuilder('project')
      .innerJoin(
        TypeOrmWorkspaceProjectMember,
        'projectMember',
        'projectMember.projectId = project.id AND projectMember.userId = :userId',
        { userId },
      )
      .innerJoin(
        TypeOrmWorkspaceMember,
        'workspaceMember',
        'workspaceMember.workspaceId = project.workspaceId AND workspaceMember.userId = :userId AND workspaceMember.status = :status',
        { userId, status: 'active' },
      )
      .where('project.id = :projectId', { projectId })
      .getOne();
    return project
      ? {
          id: project.id,
          workspaceId: project.workspaceId,
          ownerId: project.ownerId,
          name: project.name,
          envelope: project.envelope,
          storageMode: project.storageMode,
          updatedAt: project.updatedAt,
        }
      : null;
  }
  async listSharedProjects(userId: string): Promise<SharedProjectRecord[]> {
    const projects = await this.dataSource
      .getRepository(TypeOrmWorkspaceProject)
      .createQueryBuilder('project')
      .innerJoin(
        TypeOrmWorkspaceProjectMember,
        'projectMember',
        'projectMember.projectId = project.id AND projectMember.userId = :userId',
        { userId },
      )
      .innerJoin(
        TypeOrmWorkspaceMember,
        'workspaceMember',
        'workspaceMember.workspaceId = project.workspaceId AND workspaceMember.userId = :userId AND workspaceMember.status = :status',
        { userId, status: 'active' },
      )
      .getMany();
    return projects.map((project) => ({
      id: project.id,
      workspaceId: project.workspaceId,
      ownerId: project.ownerId,
      name: project.name,
      envelope: project.envelope,
      storageMode: project.storageMode,
      updatedAt: project.updatedAt,
    }));
  }
  async saveSharedProjectEnvelope(
    projectId: string,
    userId: string,
    envelope: EncryptedVaultEnvelope,
  ): Promise<'saved' | 'forbidden' | 'not-found'> {
    const projects = this.dataSource.getRepository(TypeOrmWorkspaceProject);
    const result = await projects
      .createQueryBuilder()
      .update()
      .set({ envelope })
      .where('"id" = :projectId', { projectId })
      .andWhere(
        `EXISTS (
          SELECT 1
          FROM "workspace_project_members" AS project_member
          INNER JOIN "workspace_members" AS workspace_member
            ON workspace_member."workspace_id" = "workspace_projects"."workspace_id"
            AND workspace_member."user_id" = project_member."user_id"
            AND workspace_member."status" = :status
          WHERE project_member."project_id" = "workspace_projects"."id"
            AND project_member."user_id" = :userId
        )`,
        { userId, status: 'active' },
      )
      .execute();
    if (result.affected) return 'saved';
    return (await projects.exists({ where: { id: projectId } }))
      ? 'forbidden'
      : 'not-found';
  }
}
