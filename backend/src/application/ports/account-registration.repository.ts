import type { UserRecord } from './user.repository';

export const ACCOUNT_REGISTRATION_REPOSITORY =
  'ACCOUNT_REGISTRATION_REPOSITORY';

export interface RegisterAccountRecord {
  email?: string;
  passwordHash: string;
  emailVerificationHash: string;
  emailVerificationExpiresAt: Date;
  inviteCodeHash?: string;
}

export interface AccountRegistrationRepository {
  register(input: RegisterAccountRecord): Promise<UserRecord>;
}
