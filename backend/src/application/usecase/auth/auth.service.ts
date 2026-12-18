import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { CRYPTOGRAPHY } from '@/config/constant';
import { type Cryptography } from '@/application/ports/cryptography';
import { ResponseCode } from '@/application/response/response-code';
import { ResponseResult } from '@/application/response/response-result';
import {
  EMAIL_SENDER,
  type EmailSender,
} from '@/application/ports/email-sender';
import {
  ACCOUNT_REGISTRATION_REPOSITORY,
  type AccountRegistrationRepository,
} from '@/application/ports/account-registration.repository';
import {
  USER_REPOSITORY,
  type UserRecord,
  type UserRepository,
} from '@/application/ports/user.repository';
import {
  WORKSPACE_REPOSITORY,
  type WorkspaceRepository,
} from '@/application/ports/workspace.repository';
import type { WorkspaceRole } from '@/domain/entities/role.entity';

export interface PublicUser {
  id: string;
  email: string;
  emailVerified: boolean;
  storageMode?: 'local' | 'cloud' | 'hybrid';
  role: 'user' | 'system_admin';
  mustChangePassword: boolean;
  workspaceRole: WorkspaceRole | null;
  createdAt: Date;
}

export interface AuthSession {
  accessToken: string;
  user: PublicUser;
}

export interface RegisterInput {
  email?: string;
  password: string;
  inviteCode?: string;
}

export interface RegistrationResult {
  email: string;
  emailVerificationRequired: boolean;
  verificationEmailSent: boolean;
}

export interface LoginInput {
  email: string;
  password: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(ACCOUNT_REGISTRATION_REPOSITORY)
    private readonly registrations: AccountRegistrationRepository,
    @Inject(WORKSPACE_REPOSITORY)
    private readonly workspaces: WorkspaceRepository,
    @Inject(CRYPTOGRAPHY) private readonly cryptography: Cryptography,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Inject(EMAIL_SENDER) private readonly emailSender: EmailSender,
  ) {}

  async register(
    input: RegisterInput,
  ): Promise<ResponseResult<RegistrationResult>> {
    const inviteCode = input.inviteCode?.trim();
    const email = inviteCode
      ? undefined
      : this.normalizeEmail(input.email ?? '');
    if (!inviteCode && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? '')) {
      return ResponseResult.failed(
        ResponseCode.INVALID_FORMAT,
        'Enter a valid email address.',
      );
    }
    if (input.password.length < 12 || input.password.length > 200) {
      return ResponseResult.failed(
        ResponseCode.VALIDATION_FAILED,
        'Account passwords must be between 12 and 200 characters.',
      );
    }
    this.emailSender.assertConfigured();
    const passwordHash = await this.cryptography.hashPassword(input.password);
    const verificationToken = this.generateVerificationToken();
    let user: UserRecord;
    try {
      user = await this.registrations.register({
        ...(email ? { email } : {}),
        passwordHash,
        emailVerificationHash: this.cryptography.hashToken(verificationToken),
        emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        inviteCodeHash: inviteCode
          ? this.cryptography.hashToken(inviteCode)
          : undefined,
      });
    } catch (cause) {
      if (cause instanceof Error && cause.message === 'EMAIL_EXISTS') {
        return ResponseResult.failed(
          ResponseCode.ALREADY_EXISTS,
          'An account with this email already exists.',
        );
      }
      if (cause instanceof Error && cause.message === 'INVALID_INVITATION') {
        return ResponseResult.failed(
          ResponseCode.VALIDATION_FAILED,
          'This invitation is invalid, expired, or already used.',
        );
      }
      throw cause;
    }

    const emailVerificationRequired = user.systemRole !== 'system_admin';
    let verificationEmailSent = false;
    if (emailVerificationRequired) {
      try {
        await this.emailSender.sendVerificationEmail(
          user.email,
          `${this.getAppOrigin()}/verify-email?token=${encodeURIComponent(verificationToken)}`,
        );
        verificationEmailSent = true;
      } catch (cause) {
        this.logger.error(
          'Account created, but the verification email could not be sent.',
          cause instanceof Error ? cause.stack : undefined,
        );
      }
    }
    return ResponseResult.success(
      {
        email: user.email,
        emailVerificationRequired,
        verificationEmailSent,
      },
      emailVerificationRequired
        ? verificationEmailSent
          ? 'Account created. Verify your email before signing in.'
          : 'Account created, but the verification email could not be sent. Request a fresh link to continue.'
        : 'Account created.',
      ResponseCode.CREATED,
    );
  }

  async login(input: LoginInput): Promise<ResponseResult<AuthSession>> {
    const email = this.normalizeEmail(input.email);
    const user = await this.users.findByEmailWithPassword(email);
    if (
      !user ||
      !(await this.cryptography.verifyPassword(
        input.password,
        user.passwordHash,
      ))
    ) {
      return ResponseResult.failed(
        ResponseCode.INVALID_CREDENTIALS,
        'Email or password is incorrect.',
      );
    }
    if (!user.emailVerified && user.systemRole !== 'system_admin') {
      return ResponseResult.failed(
        ResponseCode.FORBIDDEN,
        'Verify your email address before signing in.',
      );
    }
    return ResponseResult.success(await this.sessionFor(user));
  }

  async profile(userId: string): Promise<ResponseResult<PublicUser>> {
    const user = await this.users.findById(userId);
    if (!user) {
      return ResponseResult.failed(
        ResponseCode.UNAUTHORIZED,
        'Account no longer exists.',
      );
    }
    return ResponseResult.success(
      this.publicUser(user, await this.workspaceRole(userId)),
    );
  }

  async verifyEmail(
    token: string,
  ): Promise<ResponseResult<{ emailVerified: boolean }>> {
    const normalizedToken = token.trim();
    if (
      !normalizedToken ||
      normalizedToken.length > 256 ||
      !(await this.users.consumeEmailVerificationToken(
        this.cryptography.hashToken(normalizedToken),
        new Date(),
      ))
    ) {
      return ResponseResult.failed(
        ResponseCode.INVALID_FORMAT,
        'Verification link is invalid, expired, or has already been used.',
      );
    }
    return ResponseResult.success(
      { emailVerified: true },
      undefined,
      ResponseCode.UPDATED,
    );
  }

  async resendEmailVerification(
    rawEmail: string,
  ): Promise<ResponseResult<{ accepted: true }>> {
    const email = this.normalizeEmail(rawEmail);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return ResponseResult.failed(
        ResponseCode.INVALID_FORMAT,
        'Enter a valid email address.',
      );
    }
    const user = await this.users.findByEmail(email);
    if (user && !user.emailVerified && user.systemRole !== 'system_admin') {
      this.emailSender.assertConfigured();
      const token = this.generateVerificationToken();
      await this.users.save({
        id: user.id,
        emailVerificationHash: this.cryptography.hashToken(token),
        emailVerificationExpiresAt: new Date(
          Date.now() + 24 * 60 * 60 * 1000,
        ),
      });
      await this.emailSender.sendVerificationEmail(
        user.email,
        `${this.getAppOrigin()}/verify-email?token=${encodeURIComponent(token)}`,
      );
    }
    return ResponseResult.success(
      { accepted: true },
      'If the address belongs to an unverified account, a verification email has been sent.',
    );
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<ResponseResult<{ mustChangePassword: false }>> {
    if (newPassword.length < 12 || newPassword.length > 200) {
      return ResponseResult.failed(
        ResponseCode.VALIDATION_FAILED,
        'Account passwords must be between 12 and 200 characters.',
      );
    }
    const user = await this.users.findByIdWithPassword(userId);
    if (
      !user ||
      !(await this.cryptography.verifyPassword(
        currentPassword,
        user.passwordHash,
      ))
    ) {
      return ResponseResult.failed(
        ResponseCode.INVALID_CREDENTIALS,
        'Current password is incorrect.',
      );
    }
    user.passwordHash = await this.cryptography.hashPassword(newPassword);
    user.mustChangePassword = false;
    await this.users.save(user);
    return ResponseResult.success(
      { mustChangePassword: false },
      undefined,
      ResponseCode.UPDATED,
    );
  }

  normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private async sessionFor(user: UserRecord): Promise<AuthSession> {
    const token = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
    });
    return {
      accessToken: token,
      user: this.publicUser(user, await this.workspaceRole(user.id)),
    };
  }

  private async workspaceRole(userId: string): Promise<WorkspaceRole | null> {
    return this.workspaces.findMembershipRole(userId);
  }

  private publicUser(
    user: UserRecord,
    workspaceRole: WorkspaceRole | null,
  ): PublicUser {
    return {
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
      ...(user.storageMode ? { storageMode: user.storageMode } : {}),
      role: user.systemRole,
      mustChangePassword: user.mustChangePassword,
      workspaceRole,
      createdAt: user.createdAt,
    };
  }

  generateVerificationToken(): string {
    return this.cryptography.generateToken();
  }

  getAppOrigin(): string {
    return this.configService
      .get<string>('APP_ORIGIN', 'http://localhost:210')
      .replace(/\/$/, '');
  }
}
