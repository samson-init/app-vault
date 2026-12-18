import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CRYPTOGRAPHY } from '@/config/constant';
import { type Cryptography } from '@/application/ports/cryptography';
import { AuthService } from '@/application/usecase/auth/auth.service';
import {
  EMAIL_SENDER,
  type EmailSender,
} from '@/application/ports/email-sender';
import { ResponseCode } from '@/application/response/response-code';
import { ResponseResult } from '@/application/response/response-result';
import {
  WORKSPACE_REPOSITORY,
  type WorkspaceInvitationRecord,
  type WorkspaceRepository,
} from '@/application/ports/workspace.repository';
import {
  USER_ROLE_REPOSITORY,
  type IUserRoleRepository,
} from '@/application/ports/user-role.repository';
import type { WorkspaceRole } from '@/domain/entities/role.entity';
import type { EncryptedVaultEnvelope } from '@/domain/entities/vault.entity';

export interface WorkspaceSummary {
  workspaceId: string;
  joinedCount: number;
  pendingInvitationsCount: number;
  totalInvitationsCount: number;
  memberCount: number;
}

export interface WorkspaceInvitationResult {
  id: string;
  email: string;
  role: WorkspaceRole;
  projectId: string;
  projectName: string;
  status: 'pending' | 'accepted' | 'revoked';
  expiresAt: Date;
  registrationUrl: string;
  invitationCode: string;
  note: string;
}

export interface WorkspaceMembersResult {
  members: Array<{
    userId: string;
    displayName: string | null;
    role: WorkspaceRole;
    joinedAt: Date;
  }>;
  invitations: Array<{
    email: string;
    projectId: string | null;
    role: WorkspaceRole;
    status: 'pending' | 'accepted' | 'revoked' | 'expired';
    createdAt: Date;
    expiresAt: Date;
  }>;
}

@Injectable()
export class WorkspaceService {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
    @Inject(CRYPTOGRAPHY) private readonly cryptography: Cryptography,
    @Inject(WORKSPACE_REPOSITORY)
    private readonly workspaces: WorkspaceRepository,
    @Inject(USER_ROLE_REPOSITORY)
    private readonly userRoles: IUserRoleRepository,
    @Inject(EMAIL_SENDER) private readonly emailSender: EmailSender,
  ) {}

  async getSummary(userId: string): Promise<ResponseResult<WorkspaceSummary>> {
    const workspace = await this.workspaces.findOwnedWorkspace(userId);
    if (!workspace) {
      return ResponseResult.failed(
        ResponseCode.NOT_FOUND,
        'Owner workspace was not found.',
      );
    }
    const [joinedCount, pendingInvitationsCount, totalInvitationsCount] =
      await Promise.all([
        this.workspaces.countJoinedMembers(workspace.id),
        this.workspaces.countPendingInvitations(workspace.id, new Date()),
        this.workspaces.countInvitations(workspace.id),
      ]);
    return ResponseResult.success({
      workspaceId: workspace.id,
      joinedCount,
      pendingInvitationsCount,
      totalInvitationsCount,
      memberCount: joinedCount + pendingInvitationsCount,
    });
  }

  async createInvitation(
    userId: string,
    input: {
      email: string;
      projectId: string;
      projectName: string;
      role: Exclude<WorkspaceRole, 'owner'>;
      storageMode: 'cloud' | 'hybrid';
      envelope: EncryptedVaultEnvelope;
    },
  ): Promise<ResponseResult<WorkspaceInvitationResult>> {
    const email = this.authService.normalizeEmail(input.email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return ResponseResult.failed(
        ResponseCode.INVALID_FORMAT,
        'Enter a valid email address.',
      );
    }
    const membership = await this.workspaces.findPrimaryMembership(userId);
    if (
      !membership ||
      (membership.role !== 'owner' && membership.role !== 'admin')
    ) {
      return ResponseResult.failed(
        ResponseCode.FORBIDDEN,
        'Workspace administrator access is required to invite teammates.',
      );
    }
    const { projectId, projectName, role, envelope, storageMode } = input;
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        projectId,
      ) ||
      !projectName.trim() ||
      projectName.trim().length > 120 ||
      !this.isEncryptedEnvelope(envelope) ||
      (storageMode !== 'cloud' && storageMode !== 'hybrid') ||
      ![
        'admin',
        'member',
        'developer',
        'product_owner',
        'product_manager',
      ].includes(role)
    ) {
      return ResponseResult.failed(
        ResponseCode.VALIDATION_FAILED,
        'Choose a valid project, role, storage mode, and encrypted project vault.',
      );
    }
    const existingPending = await this.workspaces.findPendingInvitation(
      membership.workspaceId,
      email,
      new Date(),
    );
    if (existingPending) {
      return ResponseResult.failed(
        ResponseCode.CONFLICT,
        'An active invitation already exists for this email.',
      );
    }
    const workspaceRole = await this.userRoles.findByName(role, 'workspace');
    if (!workspaceRole) {
      return ResponseResult.failed(
        ResponseCode.VALIDATION_FAILED,
        'The selected workspace role is not configured.',
      );
    }

    this.emailSender.assertConfigured();
    const token = this.cryptography.generateToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    let invitation: WorkspaceInvitationRecord;
    try {
      invitation = await this.workspaces.createProjectInvitation({
        workspaceId: membership.workspaceId,
        projectId,
        ownerId: userId,
        projectName: projectName.trim(),
        envelope,
        storageMode,
        userId,
        invitation: {
          workspaceId: membership.workspaceId,
          projectId,
          roleId: workspaceRole.id,
          role,
          invitedById: userId,
          email,
          tokenHash: this.cryptography.hashToken(token),
          status: 'pending',
          expiresAt,
          acceptedAt: null,
        },
      });
    } catch (cause) {
      if (
        cause instanceof Error &&
        cause.message === 'PROJECT_ALREADY_SHARED'
      ) {
        return ResponseResult.failed(
          ResponseCode.CONFLICT,
          'This project is already shared with a different workspace.',
        );
      }
      throw cause;
    }
    const origin = this.configService
      .get<string>('APP_ORIGIN', 'http://localhost:210')
      .replace(/\/$/, '');
    const registrationUrl = `${origin}/register?invite=${encodeURIComponent(token)}`;
    const delivery = await this.emailSender.sendInvitationEmail(
      email,
      projectName.trim(),
      role,
      registrationUrl,
    );
    return ResponseResult.success(
      {
        id: invitation.id,
        email,
        role,
        projectId,
        projectName: projectName.trim(),
        status: invitation.status,
        expiresAt,
        registrationUrl,
        invitationCode: token,
        note: `Invitation email was sent to ${delivery.recipient}.`,
      },
      undefined,
      ResponseCode.CREATED,
    );
  }

  private isEncryptedEnvelope(value: unknown): value is EncryptedVaultEnvelope {
    if (typeof value !== 'object' || value === null) return false;
    const envelope = value as Record<string, unknown>;
    return (
      typeof envelope.salt === 'string' &&
      envelope.salt.length > 0 &&
      envelope.salt.length <= 256 &&
      typeof envelope.iv === 'string' &&
      envelope.iv.length > 0 &&
      envelope.iv.length <= 256 &&
      typeof envelope.ciphertext === 'string' &&
      envelope.ciphertext.length > 0 &&
      envelope.ciphertext.length <= 20_000_000
    );
  }

  async getInvitationForRegistration(rawToken: string) {
    const token = rawToken.trim();
    if (!token || token.length > 256) {
      return ResponseResult.failed(
        ResponseCode.NOT_FOUND,
        'This invitation is invalid, expired, or already used.',
      );
    }

    const invitation = await this.workspaces.findPendingInvitationByToken(
      this.cryptography.hashToken(token),
      new Date(),
    );
    if (!invitation) {
      return ResponseResult.failed(
        ResponseCode.NOT_FOUND,
        'This invitation is invalid, expired, or already used.',
      );
    }

    return ResponseResult.success({
      email: invitation.email,
      expiresAt: invitation.expiresAt,
    });
  }

  async acceptInvitation(
    userId: string,
    rawEmail: string,
    rawToken: string,
  ): Promise<ResponseResult<{ workspaceId: string; role: WorkspaceRole }>> {
    const token = rawToken.trim();
    if (!token) {
      return ResponseResult.failed(
        ResponseCode.VALIDATION_FAILED,
        'An invitation code is required.',
      );
    }

    const membership = await this.workspaces.acceptInvitation(
      this.cryptography.hashToken(token),
      this.authService.normalizeEmail(rawEmail),
      userId,
      new Date(),
    );
    if (!membership) {
      return ResponseResult.failed(
        ResponseCode.VALIDATION_FAILED,
        'This invitation is invalid, expired, already used, or belongs to a different email address.',
      );
    }

    return ResponseResult.success({
      workspaceId: membership.workspaceId,
      role: membership.role,
    });
  }

  async listMembers(
    userId: string,
  ): Promise<ResponseResult<WorkspaceMembersResult>> {
    const membership = await this.workspaces.findPrimaryMembership(userId);
    if (!membership) {
      return ResponseResult.failed(
        ResponseCode.FORBIDDEN,
        'Join a workspace before viewing its roster.',
      );
    }
    const workspaceId = membership.workspaceId;
    const members = await this.workspaces.listMembers(workspaceId);
    const invitations =
      membership.role === 'owner' || membership.role === 'admin'
        ? await this.workspaces.listPendingInvitations(workspaceId)
        : [];
    return ResponseResult.success({
      members: members.map((membership) => ({
        userId: membership.userId,
        displayName: membership.user?.displayName ?? null,
        role: membership.role,
        joinedAt: membership.joinedAt,
      })),
      invitations: invitations.map((invitation) => ({
        email: invitation.email,
        projectId: invitation.projectId,
        role: invitation.role,
        status:
          invitation.expiresAt > new Date() ? invitation.status : 'expired',
        createdAt: invitation.createdAt,
        expiresAt: invitation.expiresAt,
      })),
    });
  }
}
