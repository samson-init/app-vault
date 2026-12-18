import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type {
  AuthenticatedUserRecord,
  UserRecord,
  UserRepository,
} from '@/application/ports/user.repository';
import { TypeOrmUser } from '../entities';

@Injectable()
export class TypeOrmUserRepository implements UserRepository {
  constructor(private readonly dataSource: DataSource) {}

  async findById(id: string): Promise<UserRecord | null> {
    return this.dataSource.getRepository(TypeOrmUser).findOne({
      where: { id },
      relations: { settings: true, roleAssignment: { userRole: true } },
    });
  }
  async findByIdWithPassword(id: string): Promise<UserRecord | null> {
    return this.dataSource
      .getRepository(TypeOrmUser)
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.settings', 'settings')
      .leftJoinAndSelect('user.roleAssignment', 'roleAssignment')
      .leftJoinAndSelect('roleAssignment.userRole', 'systemRole')
      .addSelect('user.passwordHash')
      .addSelect('user.emailVerificationHash')
      .addSelect('user.emailVerificationExpiresAt')
      .where('user.id = :id', { id })
      .getOne();
  }
  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.dataSource.getRepository(TypeOrmUser).findOne({
      where: { email },
      relations: { settings: true, roleAssignment: { userRole: true } },
    });
  }
  async findByEmailWithPassword(email: string): Promise<UserRecord | null> {
    return this.dataSource
      .getRepository(TypeOrmUser)
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.settings', 'settings')
      .leftJoinAndSelect('user.roleAssignment', 'roleAssignment')
      .leftJoinAndSelect('roleAssignment.userRole', 'systemRole')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();
  }
  async save(user: Partial<UserRecord> & { id?: string }): Promise<UserRecord> {
    const users = this.dataSource.getRepository(TypeOrmUser);
    if (user.id) {
      const existing = await users.findOneBy({ id: user.id });
      if (!existing) throw new Error('Account no longer exists.');
      return users.save(Object.assign(existing, user));
    }
    return users.save(users.create(user));
  }
  async findAuthUserById(id: string): Promise<AuthenticatedUserRecord | null> {
    return this.dataSource
      .getRepository(TypeOrmUser)
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.roleAssignment', 'roleAssignment')
      .leftJoinAndSelect('roleAssignment.userRole', 'systemRole')
      .where('user.id = :id', { id })
      .getOne();
  }
  async consumeEmailVerificationToken(
    tokenHash: string,
    now: Date,
  ): Promise<boolean> {
    const result = await this.dataSource
      .getRepository(TypeOrmUser)
      .createQueryBuilder()
      .update(TypeOrmUser)
      .set({
        emailVerified: true,
        emailVerificationHash: null,
        emailVerificationExpiresAt: null,
      })
      .where('"email_verification_hash" = :tokenHash', { tokenHash })
      .andWhere('"email_verification_expires_at" > :now', { now })
      .execute();
    return result.affected === 1;
  }
}
