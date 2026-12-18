export interface EncryptedVaultEnvelope {
  salt: string;
  iv: string;
  ciphertext: string;
}

export interface ProjectVaultCollection {
  version: 2;
  legacyEnvelope?: EncryptedVaultEnvelope;
  projects: Record<
    string,
    {
      storageMode: 'cloud' | 'hybrid';
      envelope: EncryptedVaultEnvelope;
      updatedAt: string;
    }
  >;
}

