import type { IUserRoleRepository } from '@/application/ports/user-role.repository';
import { ResponseCode } from '@/application/response/response-code';
import { AuthUserService } from './auth.user.service';

describe('AuthUserService role administration', () => {
  const createRole = jest.fn();
  const updateRole = jest.fn();
  const deleteRole = jest.fn();
  const userRoleRepository = {
    findAll: jest.fn(),
    create: createRole,
    update: updateRole,
    delete: deleteRole,
  } as unknown as jest.Mocked<IUserRoleRepository>;
  const service = new AuthUserService(userRoleRepository);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects creation of reserved role names', async () => {
    const result = await service.createUserRole({
      name: ' SYSTEM_ADMIN ',
      description: 'Another admin role',
      scope: 'workspace',
    });

    expect(result.isSuccess).toBe(false);
    expect(result.code).toBe(ResponseCode.CONFLICT);
    expect(createRole).not.toHaveBeenCalled();
  });

  it('returns a conflict when an assigned role cannot be changed', async () => {
    updateRole.mockResolvedValue('in-use');

    const result = await service.updateUserRole('role-id', {
      name: 'new-name',
    });

    expect(result.isSuccess).toBe(false);
    expect(result.code).toBe(ResponseCode.CONFLICT);
  });

  it('returns a conflict when an assigned role cannot be deleted', async () => {
    deleteRole.mockResolvedValue('in-use');

    const result = await service.deleteUserRole('role-id');

    expect(result.isSuccess).toBe(false);
    expect(result.code).toBe(ResponseCode.CONFLICT);
  });
});
