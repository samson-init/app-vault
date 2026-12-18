import type {
  EncryptedVaultEnvelope,
  ProjectVaultCollection,
} from '@/domain/entities/vault.entity';
import type { UserRecord } from './user.repository';

export const VAULT_REPOSITORY = 'VAULT_REPOSITORY';

export interface VaultRecordData {
  userId: string;
  envelope: EncryptedVaultEnvelope | ProjectVaultCollection;
  updatedAt: Date;
}

export interface VaultRepository {
  findUserById(id: string): Promise<UserRecord | null>;
  findByUserId(userId: string): Promise<VaultRecordData | null>;
  save(
    userId: string,
    envelope: EncryptedVaultEnvelope | ProjectVaultCollection,
  ): Promise<VaultRecordData>;
}
