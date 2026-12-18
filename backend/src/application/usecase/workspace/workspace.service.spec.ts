jest.mock('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));
jest.mock('@/application/usecase/auth/auth.service', () => ({
  AuthService: class AuthService {},
}));

import type { ConfigService } from '@nestjs/config';
import type { Cryptography } from '@/application/ports/cryptography';
import type { IUserRoleRepository } from '@/application/ports/user-role.repository';
import type {
  WorkspaceInvitationRecord,
  WorkspaceRepository,
} from '@/application/ports/workspace.repository';
import { ResponseCode } from '@/application/response/response-code';
import type { AuthService } from '@/application/usecase/auth/auth.service';
import { WorkspaceService } from './workspace.service';

describe('WorkspaceService project invitations', () => {
  type CreateProjectInvitationInput = Parameters<
    WorkspaceRepository['createProjectInvitation']
  >[0];
  const createProjectInvitation = jest.fn<
    Promise<WorkspaceInvitationRecord>,
    [CreateProjectInvitationInput]
  >();
  const findPendingInvitation = jest.fn();
  const findPrimaryMembership = jest.fn();
  const workspaces = {
    createProjectInvitation,
    findPendingInvitation,
    findPrimaryMembership,
  } as unknown as WorkspaceRepository;
  const authService = {
    normalizeEmail: (email: string) => email.trim().toLowerCase(),
  } as AuthService;
  const cryptography = {
    generateToken: () => 'invitation-token',
    hashToken: (token: string) => `hashed:${token}`,
  } as unknown as Cryptography;
  const configService = {
    get: (_key: string, fallback: string) => fallback,
  } as unknown as ConfigService;
  const findByName = jest.fn().mockResolvedValue({
    id: 'developer-role-id',
    name: 'developer',
    description: 'Project developer',
    scope: 'workspace',
  });
  const userRoles = {
    findByName,
  } as unknown as IUserRoleRepository;
  const emailSender = {
    assertConfigured: jest.fn(),
    sendVerificationEmail: jest.fn(),
    sendInvitationEmail: jest.fn().mockResolvedValue({
      recipient: 'developer@example.com',
    }),
    sendTestEmail: jest.fn(),
  };
  const service = new WorkspaceService(
    authService,
    configService,
    cryptography,
    workspaces,
    userRoles,
    emailSender,
  );
  const input = {
    email: 'Developer@Example.com',
    projectId: '4e649c7f-2af5-4c64-98ad-8be8b6ee4e18',
    projectName: 'Yacht Web',
    role: 'developer' as const,
    storageMode: 'cloud' as const,
    envelope: { salt: 'salt', iv: 'iv', ciphertext: 'encrypted-project' },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    findPrimaryMembership.mockResolvedValue({
      workspaceId: 'workspace-id',
      role: 'admin',
    });
    findPendingInvitation.mockResolvedValue(null);
    createProjectInvitation.mockImplementation(({ invitation }) =>
      Promise.resolve({
        id: 'invitation-id',
        createdAt: new Date(),
        ...invitation,
      }),
    );
  });

  it('stores the selected role and encrypted project with the invitation', async () => {
    const result = await service.createInvitation('admin-id', input);

    expect(result.isSuccess).toBe(true);
    expect(result.data).toMatchObject({
      email: 'developer@example.com',
      role: 'developer',
      projectId: input.projectId,
      projectName: input.projectName,
    });
    expect(createProjectInvitation).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: 'workspace-id',
        projectId: input.projectId,
        projectName: input.projectName,
        envelope: input.envelope,
        userId: 'admin-id',
      }),
    );
    expect(createProjectInvitation.mock.calls[0]?.[0].invitation).toMatchObject(
      {
        email: 'developer@example.com',
        role: 'developer',
        roleId: 'developer-role-id',
        projectId: input.projectId,
      },
    );
    expect(findByName).toHaveBeenCalledWith('developer', 'workspace');
    expect(result.data?.registrationUrl).not.toContain('encrypted-project');
    expect(emailSender.sendInvitationEmail).toHaveBeenCalledWith(
      'developer@example.com',
      'Yacht Web',
      'developer',
      expect.stringContaining('/register?invite=invitation-token'),
    );
    expect(result.data?.note).toContain('developer@example.com');
    expect(emailSender.assertConfigured).toHaveBeenCalledTimes(1);
  });

  it('rejects project invitations from non-admin workspace roles', async () => {
    findPrimaryMembership.mockResolvedValue({
      workspaceId: 'workspace-id',
      role: 'developer',
    });

    const result = await service.createInvitation('developer-id', input);

    expect(result.isSuccess).toBe(false);
    expect(result.code).toBe(ResponseCode.FORBIDDEN);
    expect(createProjectInvitation).not.toHaveBeenCalled();
  });
});
