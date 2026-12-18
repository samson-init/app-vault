import type {
  UserRecord,
} from '@/application/ports/user.repository';
import type {
  VaultRepository,
} from '@/application/ports/vault.repository';
import type {
  WorkspaceRepository,
} from '@/application/ports/workspace.repository';
import { ResponseCode } from '@/application/response/response-code';
import { VaultService } from './vault.service';

describe('VaultService project access', () => {
  const findUserById = jest.fn();
  const findByUserId = jest.fn();
  const save = jest.fn();
  const vaults = {
    findUserById,
    findByUserId,
    save,
  } as unknown as VaultRepository;
  const findPrimaryMembership = jest.fn();
  const listSharedProjects = jest.fn();
  const saveSharedProjectEnvelope = jest.fn();
  const workspaces = {
    findPrimaryMembership,
    listSharedProjects,
    saveSharedProjectEnvelope,
  } as unknown as WorkspaceRepository;
  const service = new VaultService(vaults, workspaces);
  const user: UserRecord = {
    id: 'developer-id',
    email: 'developer@example.com',
    displayName: 'Developer',
    passwordHash: 'hash',
    emailVerified: true,
    emailVerificationHash: null,
    emailVerificationExpiresAt: null,
    storageMode: null,
    systemRole: 'user',
    mustChangePassword: false,
    createdAt: new Date(),
  };
  const envelope = { salt: 'salt', iv: 'iv', ciphertext: 'encrypted' };
  const projectId = '4e649c7f-2af5-4c64-98ad-8be8b6ee4e18';

  beforeEach(() => {
    jest.clearAllMocks();
    findUserById.mockResolvedValue(user);
    findByUserId.mockResolvedValue(null);
    findPrimaryMembership.mockResolvedValue({
      workspaceId: 'workspace-id',
      role: 'developer',
    });
    saveSharedProjectEnvelope.mockResolvedValue('not-found');
  });

  it('prevents a non-admin from creating a new cloud project', async () => {
    const result = await service.saveProjectEnvelope(
      user.id,
      projectId,
      'cloud',
      envelope,
    );

    expect(result.isSuccess).toBe(false);
    expect(result.code).toBe(ResponseCode.FORBIDDEN);
    expect(save).not.toHaveBeenCalled();
  });

  it('allows an active project member to sync the shared encrypted project', async () => {
    saveSharedProjectEnvelope.mockResolvedValue('saved');

    const result = await service.saveProjectEnvelope(
      user.id,
      projectId,
      'cloud',
      envelope,
    );

    expect(result.isSuccess).toBe(true);
    expect(saveSharedProjectEnvelope).toHaveBeenCalledWith(
      projectId,
      user.id,
      envelope,
    );
    expect(save).not.toHaveBeenCalled();
  });

  it('does not let a non-member write a shared project', async () => {
    saveSharedProjectEnvelope.mockResolvedValue('forbidden');

    const result = await service.saveProjectEnvelope(
      user.id,
      projectId,
      'cloud',
      envelope,
    );

    expect(result.isSuccess).toBe(false);
    expect(result.code).toBe(ResponseCode.FORBIDDEN);
    expect(save).not.toHaveBeenCalled();
  });
});
