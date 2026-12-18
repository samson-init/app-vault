import { ResponseResult } from '@/application/response/response-result';
import { Inject, Injectable } from '@nestjs/common';
import {
  USER_ROLE_REPOSITORY,
  type UserRoleRecord,
  type IUserRoleRepository,
} from '@/application/ports/user-role.repository';
import { ResponseCode } from '@/application/response/response-code';

const reservedRoleNames = new Set([
  'user',
  'system_admin',
  'owner',
  'admin',
  'member',
  'developer',
  'product_owner',
  'product_manager',
]);

@Injectable()
export class AuthUserService {
  constructor(
    @Inject(USER_ROLE_REPOSITORY)
    private readonly userRoleRepository: IUserRoleRepository,
  ) {}

  async getAllUserRoles(): Promise<ResponseResult<UserRoleRecord[]>> {
    const roles = await this.userRoleRepository.findAll();
    return ResponseResult.success(roles);
  }

  async createUserRole(
    input: Pick<UserRoleRecord, 'name' | 'description' | 'scope'>,
  ): Promise<ResponseResult<null>> {
    if (reservedRoleNames.has(input.name.trim().toLowerCase())) {
      return ResponseResult.failed<null>(
        ResponseCode.CONFLICT,
        'This role name is reserved.',
      );
    }
    await this.userRoleRepository.create({
      ...input,
      name: input.name.trim().toLowerCase(),
    });
    return ResponseResult.success(null, undefined, ResponseCode.CREATED);
  }

  async updateUserRole(
    id: string,
    input: Partial<Pick<UserRoleRecord, 'name' | 'description' | 'scope'>>,
  ): Promise<ResponseResult<null>> {
    const updated = await this.userRoleRepository.update(id, input);
    if (updated === 'not-found') {
      return ResponseResult.failed<null>(ResponseCode.NOT_FOUND);
    }
    if (updated === 'in-use') {
      return ResponseResult.failed<null>(
        ResponseCode.CONFLICT,
        'This role is reserved or has assignments.',
      );
    }
    return ResponseResult.success(null, undefined, ResponseCode.UPDATED);
  }

  async deleteUserRole(id: string): Promise<ResponseResult<null>> {
    const deleted = await this.userRoleRepository.delete(id);
    if (deleted === 'not-found') {
      return ResponseResult.failed<null>(ResponseCode.NOT_FOUND);
    }
    if (deleted === 'in-use') {
      return ResponseResult.failed<null>(
        ResponseCode.CONFLICT,
        'This role is reserved or assigned and cannot be deleted.',
      );
    }
    return ResponseResult.success(null, undefined, ResponseCode.DELETED);
  }
}
