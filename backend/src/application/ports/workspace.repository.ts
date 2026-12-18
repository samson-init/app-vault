import type { WorkspaceRole } from '@/domain/entities/role.entity';
import type { EncryptedVaultEnvelope } from '@/domain/entities/vault.entity';
import type { UserRecord } from './user.repository';

export const WORKSPACE_REPOSITORY = 'WORKSPACE_REPOSITORY';

export type { WorkspaceRole } from '@/domain/entities/role.entity';

export interface WorkspaceRecord {
  id: string;
  name?: string | null;
  ownerId?: string;
  createdAt: Date;
}

export interface WorkspaceMemberRecord {
  id: string;
  workspaceId: string;
  userId: string;
  roleId: string;
  role: WorkspaceRole;
  status: 'active' | 'suspended';
  joinedAt: Date;
  user?: UserRecord;
}

export interface WorkspaceInvitationRecord {
  id: string;
  workspaceId: string;
  projectId: string | null;
  roleId: string;
  role: WorkspaceRole;
  invitedById: string;
  email: string;
  tokenHash: string;
  status: 'pending' | 'accepted' | 'revoked';
  createdAt: Date;
  expiresAt: Date;
  acceptedAt: Date | null;
}

export interface SharedProjectRecord {
  id: string;
  workspaceId: string;
  ownerId: string;
  name: string;
  envelope: EncryptedVaultEnvelope;
  storageMode: 'cloud' | 'hybrid';
  updatedAt: Date;
}

export interface WorkspaceRepository {
  findOwnedWorkspace(ownerId: string): Promise<WorkspaceRecord | null>;
  findPrimaryMembership(userId: string): Promise<WorkspaceMemberRecord | null>;
  findMembershipRole(userId: string): Promise<WorkspaceRole | null>;
  countJoinedMembers(workspaceId: string): Promise<number>;
  countPendingInvitations(workspaceId: string, now: Date): Promise<number>;
  countInvitations(workspaceId: string): Promise<number>;
  findMember(
    workspaceId: string,
    email: string,
  ): Promise<WorkspaceMemberRecord | null>;
  findMemberByUserId(
    workspaceId: string,
    userId: string,
  ): Promise<WorkspaceMemberRecord | null>;
  findInvitedUser(email: string): Promise<UserRecord | null>;
  findPendingInvitation(
    workspaceId: string,
    email: string,
    now: Date,
  ): Promise<WorkspaceInvitationRecord | null>;
  findPendingInvitationByToken(
    tokenHash: string,
    now: Date,
  ): Promise<WorkspaceInvitationRecord | null>;
  createInvitation(
    input: Omit<
      WorkspaceInvitationRecord,
      'id' | 'createdAt' | 'acceptedAt'
    > & { acceptedAt: null },
  ): Promise<WorkspaceInvitationRecord>;
  createProjectInvitation(input: {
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
  }): Promise<WorkspaceInvitationRecord>;
  acceptInvitation(
    tokenHash: string,
    email: string,
    userId: string,
    now: Date,
  ): Promise<WorkspaceMemberRecord | null>;
  listMembers(workspaceId: string): Promise<WorkspaceMemberRecord[]>;
  listPendingInvitations(
    workspaceId: string,
  ): Promise<WorkspaceInvitationRecord[]>;
  findSharedProject(
    projectId: string,
    userId: string,
  ): Promise<SharedProjectRecord | null>;
  listSharedProjects(userId: string): Promise<SharedProjectRecord[]>;
  saveSharedProjectEnvelope(
    projectId: string,
    userId: string,
    envelope: EncryptedVaultEnvelope,
  ): Promise<'saved' | 'forbidden' | 'not-found'>;
}
