import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type {
  VaultRecordData,
  VaultRepository,
} from '@/application/ports/vault.repository';
import type { UserRecord } from '@/application/ports/user.repository';
import type {
  EncryptedVaultEnvelope,
  ProjectVaultCollection,
} from '@/domain/entities/vault.entity';
import { TypeOrmUser, TypeOrmVaultRecord } from '../entities';

@Injectable()
export class TypeOrmVaultRepository implements VaultRepository {
  constructor(private readonly dataSource: DataSource) {}

  async findUserById(id: string): Promise<UserRecord | null> {
    return this.dataSource.getRepository(TypeOrmUser).findOneBy({ id });
  }

  async findByUserId(userId: string): Promise<VaultRecordData | null> {
    const record = await this.dataSource
      .getRepository(TypeOrmVaultRecord)
      .findOneBy({ userId });
    return record
      ? {
          userId: record.userId,
          envelope: record.envelope,
          updatedAt: record.updatedAt,
        }
      : null;
  }

  async save(
    userId: string,
    envelope: EncryptedVaultEnvelope | ProjectVaultCollection,
  ): Promise<VaultRecordData> {
    const vaults = this.dataSource.getRepository(TypeOrmVaultRecord);
    const existing = await vaults.findOneBy({ userId });
    const record = existing
      ? Object.assign(existing, { envelope })
      : vaults.create({ userId, envelope });
    const saved = await vaults.save(record);
    return {
      userId: saved.userId,
      envelope: saved.envelope,
      updatedAt: saved.updatedAt,
    };
  }
}
