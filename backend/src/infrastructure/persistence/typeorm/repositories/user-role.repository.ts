import type { UserRoleRecord } from '@/application/ports/user-role.repository';
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  TypeOrmUserRoleAssignment,
  TypeOrmWorkspaceInvitation,
  TypeOrmWorkspaceMember,
  UserRole,
} from '../entities';
import type { IUserRoleRepository } from '@/application/ports/user-role.repository';

const reservedRoles = new Set([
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
export class TypeOrmUserRoleRepository implements IUserRoleRepository {
  constructor(private readonly dataSource: DataSource) {}

  async findByName(
    name: string,
    scope: UserRoleRecord['scope'],
  ): Promise<UserRoleRecord | null> {
    return this.dataSource
      .getRepository(UserRole)
      .findOne({ where: { name, scope } });
  }

  async findById(id: string): Promise<UserRoleRecord | null> {
    return this.dataSource.getRepository(UserRole).findOneBy({ id });
  }

  async findAll(): Promise<UserRoleRecord[]> {
    return this.dataSource.getRepository(UserRole).find();
  }

  async create(input: {
    name: string;
    description: string;
    scope: UserRoleRecord['scope'];
  }): Promise<UserRoleRecord> {
    const roles = this.dataSource.getRepository(UserRole);
    return roles.save(
      roles.create({ ...input, name: input.name.trim().toLowerCase() }),
    );
  }

  async update(
    id: string,
    input: {
      name?: string;
      description?: string;
      scope?: UserRoleRecord['scope'];
    },
  ): Promise<'updated' | 'not-found' | 'in-use'> {
    const roles = this.dataSource.getRepository(UserRole);
    const role = await roles.findOneBy({ id });
    if (!role) return 'not-found';
    const name = input.name?.trim().toLowerCase();

    if (
      reservedRoles.has(role.name) &&
      ((name !== undefined && name !== role.name) ||
        (input.scope !== undefined && input.scope !== role.scope))
    ) {
      return 'in-use';
    }

    if (
      (name !== undefined && name !== role.name) ||
      (input.scope !== undefined && input.scope !== role.scope)
    ) {
      const [assignments, memberships, invitations] = await this.countReferences(id);
      if (assignments + memberships + invitations > 0) return 'in-use';
    }

    const result = await this.dataSource
      .getRepository(UserRole)
      .update({ id }, { ...input, ...(name !== undefined ? { name } : {}) });
    return (result.affected ?? 0) > 0 ? 'updated' : 'not-found';
  }

  async delete(id: string): Promise<'deleted' | 'not-found' | 'in-use'> {
    const role = await this.findById(id);
    if (!role) return 'not-found';
    if (reservedRoles.has(role.name)) return 'in-use';

    const [assignments, memberships, invitations] = await this.countReferences(id);
    if (assignments + memberships + invitations > 0) return 'in-use';

    const result = await this.dataSource.getRepository(UserRole).softDelete(id);
    return (result.affected ?? 0) > 0 ? 'deleted' : 'not-found';
  }

  private countReferences(id: string): Promise<[number, number, number]> {
    return Promise.all([
      this.dataSource
        .getRepository(TypeOrmUserRoleAssignment)
        .countBy({ userRoleId: id }),
      this.dataSource
        .getRepository(TypeOrmWorkspaceMember)
        .createQueryBuilder('membership')
        .withDeleted()
        .where('membership.userRoleId = :id', { id })
        .getCount(),
      this.dataSource
        .getRepository(TypeOrmWorkspaceInvitation)
        .createQueryBuilder('invitation')
        .withDeleted()
        .where('invitation.userRoleId = :id', { id })
        .getCount(),
    ]);
  }
}
