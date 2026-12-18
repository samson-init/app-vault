jest.mock('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));
jest.mock('@/application/usecase/auth/auth.service', () => ({
  AuthService: class AuthService {},
}));

import { ConfigService } from '@nestjs/config';
import type {
  AuditLogInput,
  AdminRepository,
} from '@/application/ports/admin.repository';
import type { UserRepository } from '@/application/ports/user.repository';
import type {
  WorkspaceRepository,
} from '@/application/ports/workspace.repository';
import type { Cryptography } from '@/application/ports/cryptography';
import { ResponseCode } from '@/application/response/response-code';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  const listAuditLogsMock = jest.fn();
  const assignSystemAdministratorMock = jest.fn();
  const setOrganizationMemberStatusMock = jest.fn();
  const saveOrganizationUsageReportMock = jest.fn();
  const writeAuditLogMock = jest.fn<Promise<void>, [AuditLogInput]>();
  const adminRepository = {
    organizationExists: jest.fn(),
    purgeExpiredAuditLogs: jest.fn(),
    listAuditLogs: listAuditLogsMock,
    assignSystemAdministrator: assignSystemAdministratorMock,
    setOrganizationMemberStatus: setOrganizationMemberStatusMock,
    saveOrganizationUsageReport: saveOrganizationUsageReportMock,
    revokeSystemAdministrator: jest.fn(),
    writeAuditLog: writeAuditLogMock,
  } as unknown as AdminRepository;
  const users = {
    findByIdWithPassword: jest.fn(),
    findByEmail: jest.fn(),
  } as unknown as UserRepository;
  const workspaces = {
    findPrimaryMembership: jest.fn(),
  } as unknown as WorkspaceRepository;
  const cryptography = {
    verifyPassword: jest.fn(),
    hashToken: jest.fn(),
  } as unknown as Cryptography;
  const configService = {} as ConfigService;
  const service = new AdminService(
    adminRepository,
    users,
    workspaces,
    cryptography,
    configService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects audit queries spanning more than one year', async () => {
    const result = await service.listAuditLogs({
      category: 'login',
      from: '2020-01-01T00:00:00.000Z',
      page: 1,
      pageSize: 25,
    });

    expect(result.isSuccess).toBe(false);
    expect(result.code).toBe(ResponseCode.VALIDATION_FAILED);
    expect(listAuditLogsMock).not.toHaveBeenCalled();
  });

  it('requires password re-authentication before assigning system-admin access', async () => {
    users.findByIdWithPassword = jest.fn().mockResolvedValue({
      id: 'actor-id',
      passwordHash: 'stored-hash',
    });
    cryptography.verifyPassword = jest.fn().mockResolvedValue(false);

    const result = await service.assignSystemAdministrator(
      'actor-id',
      'incorrect-password',
      'new-admin@example.com',
    );

    expect(result.isSuccess).toBe(false);
    expect(result.code).toBe(ResponseCode.INVALID_CREDENTIALS);
    expect(assignSystemAdministratorMock).not.toHaveBeenCalled();
  });

  it('rejects granting system-admin access to a workspace account', async () => {
    users.findByIdWithPassword = jest.fn().mockResolvedValue({
      id: 'actor-id',
      passwordHash: 'stored-hash',
    });
    cryptography.verifyPassword = jest.fn().mockResolvedValue(true);
    assignSystemAdministratorMock.mockResolvedValue('has-workspace');

    const result = await service.assignSystemAdministrator(
      'actor-id',
      'correct-password',
      'workspace-user@example.com',
    );

    expect(result.isSuccess).toBe(false);
    expect(result.code).toBe(ResponseCode.OPERATION_NOT_ALLOWED);
    expect(result.message).toContain('standalone accounts');
  });

  it('requires password re-authentication before changing organization membership', async () => {
    users.findByIdWithPassword = jest.fn().mockResolvedValue({
      id: 'actor-id',
      passwordHash: 'stored-hash',
    });
    cryptography.verifyPassword = jest.fn().mockResolvedValue(false);

    const result = await service.setOrganizationMemberStatus(
      'actor-id',
      'incorrect-password',
      'workspace-id',
      'member-id',
      'suspended',
    );

    expect(result.isSuccess).toBe(false);
    expect(result.code).toBe(ResponseCode.INVALID_CREDENTIALS);
    expect(setOrganizationMemberStatusMock).not.toHaveBeenCalled();
  });

  it('accepts usage reports only from active organization members', async () => {
    workspaces.findPrimaryMembership = jest.fn().mockResolvedValue(null);

    const result = await service.saveOrganizationUsageReport('member-id', {
      projectCount: 1,
      environmentCount: 2,
      secretCount: 3,
    });

    expect(result.isSuccess).toBe(false);
    expect(result.code).toBe(ResponseCode.FORBIDDEN);
    expect(saveOrganizationUsageReportMock).not.toHaveBeenCalled();
  });

  it('associates failed known-account logins without writing the email address', async () => {
    users.findByEmail = jest.fn().mockResolvedValue({
      id: 'member-id',
      email: 'member@example.com',
      displayName: 'Member Name',
      systemRole: 'user',
    });
    workspaces.findPrimaryMembership = jest.fn().mockResolvedValue({
      workspaceId: 'workspace-id',
      role: 'member',
    });
    writeAuditLogMock.mockResolvedValue(undefined);

    await service.recordLogin({
      userId: null,
      email: 'MEMBER@example.com',
      successful: false,
      ipAddress: '127.0.0.1',
      device: 'test browser',
    });

    expect(writeAuditLogMock).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: 'workspace-id',
        userId: 'member-id',
        username: 'Member Name',
        category: 'login',
        outcome: 'failure',
      }),
    );
    const auditRecord = writeAuditLogMock.mock.calls[0]?.[0];
    expect(auditRecord).not.toHaveProperty('email');
  });
});
