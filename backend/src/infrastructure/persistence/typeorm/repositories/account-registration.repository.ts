import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type {
  AccountRegistrationRepository,
  RegisterAccountRecord,
} from '@/application/ports/account-registration.repository';
import type { UserRecord } from '@/application/ports/user.repository';
import {
  TypeOrmUser,
  TypeOrmUserRoleAssignment,
  TypeOrmUserSettings,
  TypeOrmWorkspace,
  TypeOrmWorkspaceInvitation,
  TypeOrmWorkspaceMember,
  TypeOrmWorkspaceProject,
  TypeOrmWorkspaceProjectMember,
  UserRole,
} from '../entities';

@Injectable()
export class TypeOrmAccountRegistrationRepository
  implements AccountRegistrationRepository
{
  constructor(private readonly dataSource: DataSource) {}

  async register(input: RegisterAccountRecord): Promise<UserRecord> {
    return this.dataSource.transaction(async (manager) => {
      const users = manager.getRepository(TypeOrmUser);
      const invitations = manager.getRepository(TypeOrmWorkspaceInvitation);
      const invitation = input.inviteCodeHash
        ? await invitations
            .createQueryBuilder('invitation')
            .where('invitation.tokenHash = :tokenHash', {
              tokenHash: input.inviteCodeHash,
            })
            .andWhere('invitation.status = :status', { status: 'pending' })
            .andWhere('invitation.expiresAt > :now', { now: new Date() })
            .setLock('pessimistic_write')
            .getOne()
        : null;
      if (input.inviteCodeHash && !invitation)
        throw new Error('INVALID_INVITATION');

      const email = invitation?.email ?? input.email?.trim().toLowerCase();
      if (!email) throw new Error('INVALID_INVITATION');
      if (await users.findOneBy({ email })) throw new Error('EMAIL_EXISTS');

      const user = await users.save(
        users.create({
          email,
          displayName: email.split('@', 1)[0] || null,
          passwordHash: input.passwordHash,
          emailVerificationHash: input.emailVerificationHash,
          emailVerificationExpiresAt: input.emailVerificationExpiresAt,
        }),
      );
      const userRole = await manager.getRepository(UserRole).findOneBy({
        name: 'user',
        scope: 'system',
      });
      if (!userRole) throw new Error('SYSTEM_USER_ROLE_NOT_CONFIGURED');

      const assignments = manager.getRepository(TypeOrmUserRoleAssignment);
      await assignments.save(
        assignments.create({
          user,
          userId: user.id,
          userRole,
          userRoleId: userRole.id,
          scope: 'system',
          assignedAt: new Date(),
          assignedByUserId: null,
        }),
      );
      await manager.getRepository(TypeOrmUserSettings).save(
        manager.getRepository(TypeOrmUserSettings).create({
          user,
          userId: user.id,
          storageMode: null,
        }),
      );

      const memberships = manager.getRepository(TypeOrmWorkspaceMember);
      if (invitation) {
        const workspaces = manager.getRepository(TypeOrmWorkspace);
        const invitationWorkspace = await workspaces.findOneBy({
          id: invitation.workspaceId,
        });
        if (!invitationWorkspace) throw new Error('INVALID_INVITATION');
        const role = await manager.getRepository(UserRole).findOneBy({
          id: invitation.userRoleId,
          scope: 'workspace',
        });
        if (!role) throw new Error('INVALID_INVITATION');
        await memberships.save(
          memberships.create({
            workspace: invitationWorkspace,
            user,
            userRoleId: role.id,
            roleScope: 'workspace',
            userRole: role,
          }),
        );
        if (invitation.projectId) {
          const project = await manager
            .getRepository(TypeOrmWorkspaceProject)
            .findOneBy({
              id: invitation.projectId,
              workspaceId: invitation.workspaceId,
            });
          if (!project) throw new Error('INVALID_INVITATION');
          const projectMembers = manager.getRepository(
            TypeOrmWorkspaceProjectMember,
          );
          await projectMembers.save(projectMembers.create({ project, user }));
        }
        invitation.status = 'accepted';
        invitation.acceptedAt = new Date();
        await invitations.save(invitation);
      } else {
        const workspaces = manager.getRepository(TypeOrmWorkspace);
        const workspaceName = `${user.displayName || 'Personal'} workspace`;
        const workspace = await workspaces.save(
          workspaces.create({ owner: user, name: workspaceName }),
        );
        const ownerRole = await manager.getRepository(UserRole).findOneBy({
          name: 'owner',
          scope: 'workspace',
        });
        if (!ownerRole)
          throw new Error('WORKSPACE_OWNER_ROLE_NOT_CONFIGURED');
        await memberships.save(
          memberships.create({
            workspace,
            user,
            userRoleId: ownerRole.id,
            roleScope: 'workspace',
            userRole: ownerRole,
          }),
        );
      }

      return user;
    });
  }
}
