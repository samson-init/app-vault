export const USER_REPOSITORY = 'USER_REPOSITORY';

export interface UserRecord {
  id: string;
  email: string;
  displayName: string | null;
  passwordHash: string;
  emailVerified: boolean;
  emailVerificationHash: string | null;
  emailVerificationExpiresAt: Date | null;
  storageMode: 'local' | 'cloud' | 'hybrid' | null;
  systemRole: 'user' | 'system_admin';
  mustChangePassword: boolean;
  createdAt: Date;
}

export type AuthenticatedUserRecord = Pick<
  UserRecord,
  'id' | 'systemRole' | 'mustChangePassword' | 'emailVerified'
>;

export interface UserRepository {
  findById(id: string): Promise<UserRecord | null>;
  findByIdWithPassword(id: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findByEmailWithPassword(email: string): Promise<UserRecord | null>;
  consumeEmailVerificationToken(tokenHash: string, now: Date): Promise<boolean>;
  save(user: Partial<UserRecord> & { id?: string }): Promise<UserRecord>;
  findAuthUserById(id: string): Promise<AuthenticatedUserRecord | null>;
}
