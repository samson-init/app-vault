export interface Cryptography {
  hashPassword(password: string): Promise<string>;
  verifyPassword(password: string, passwordHash: string): Promise<boolean>;
  hashToken(token: string): string;
  generateToken(): string;
}
