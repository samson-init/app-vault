import type { UserRoleScope } from '@/domain/entities/role.entity';

export type { UserRoleScope } from '@/domain/entities/role.entity';

export const USER_ROLE_REPOSITORY = 'USER_ROLE_REPOSITORY';

export interface UserRoleRecord {
  id: string;
  name: string;
  description: string;
  scope: UserRoleScope;
}

export interface IUserRoleRepository {
  findByName(
    name: string,
    scope: UserRoleScope,
  ): Promise<UserRoleRecord | null>;
  findById(id: string): Promise<UserRoleRecord | null>;
  findAll(): Promise<UserRoleRecord[]>;
  create(input: {
    name: string;
    description: string;
    scope: UserRoleScope;
  }): Promise<UserRoleRecord>;
  update(
    id: string,
    input: { name?: string; description?: string; scope?: UserRoleScope },
  ): Promise<'updated' | 'not-found' | 'in-use'>;
  delete(id: string): Promise<'deleted' | 'not-found' | 'in-use'>;
}
