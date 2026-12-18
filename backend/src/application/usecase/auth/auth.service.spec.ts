jest.mock('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));
jest.mock('@nestjs/jwt', () => ({
  JwtService: class JwtService {},
}));

import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { AccountRegistrationRepository } from '@/application/ports/account-registration.repository';
import type { Cryptography } from '@/application/ports/cryptography';
import type { UserRecord, UserRepository } from '@/application/ports/user.repository';
import type { WorkspaceRepository } from '@/application/ports/workspace.repository';
import { AuthService } from './auth.service';

describe('AuthService invitation registration', () => {
  it('does not trust a client-supplied email when an invitation code is present', async () => {
    type RegistrationInput = Parameters<
      AccountRegistrationRepository['register']
    >[0];
    const invitedUser: UserRecord = {
      id: 'invited-user-id',
      email: 'invitee@example.com',
      displayName: 'invitee',
      passwordHash: 'password-hash',
      emailVerified: false,
      emailVerificationHash: 'verification-hash',
      emailVerificationExpiresAt: new Date(),
      storageMode: null,
      systemRole: 'user',
      mustChangePassword: false,
      createdAt: new Date(),
    };
    const registerMock = jest
      .fn<Promise<UserRecord>, [RegistrationInput]>()
      .mockResolvedValue(invitedUser);
    const users = {} as unknown as UserRepository;
    const registrations = {
      register: registerMock,
    } as unknown as AccountRegistrationRepository;
    const workspaces = {
      findMembershipRole: jest.fn().mockResolvedValue('member'),
    } as unknown as WorkspaceRepository;
    const cryptography = {
      hashPassword: jest.fn().mockResolvedValue('password-hash'),
      hashToken: jest.fn((token: string) => `hashed:${token}`),
      generateToken: jest.fn().mockReturnValue('verification-token'),
    } as unknown as Cryptography;
    const jwtService = {
      signAsync: jest.fn().mockResolvedValue('session-token'),
    } as JwtService;
    const configService = {
      get: jest.fn((_key: string, fallback: string) => fallback),
    } as unknown as ConfigService;
    const emailSender = {
      assertConfigured: jest.fn(),
      sendVerificationEmail: jest.fn().mockResolvedValue({
        recipient: 'invitee@example.com',
      }),
      sendInvitationEmail: jest.fn(),
      sendTestEmail: jest.fn(),
    };
    const service = new AuthService(
      users,
      registrations,
      workspaces,
      cryptography,
      jwtService,
      configService,
      emailSender,
    );

    const result = await service.register({
      email: 'attacker@example.com',
      password: 'a-secure-account-password',
      inviteCode: 'single-use-invitation-token',
    });

    expect(registerMock).toHaveBeenCalledWith(
      expect.objectContaining({
        inviteCodeHash: 'hashed:single-use-invitation-token',
      }),
    );
    expect(registerMock.mock.calls[0]?.[0]).not.toHaveProperty('email');
    expect(result.data?.email).toBe('invitee@example.com');
    expect(result.data?.emailVerificationRequired).toBe(true);
    expect(result.data?.verificationEmailSent).toBe(true);
    expect(emailSender.sendVerificationEmail).toHaveBeenCalledWith(
      'invitee@example.com',
      'http://localhost:210/verify-email?token=verification-token',
    );
    expect(result.message).toContain('Verify your email');
    expect(emailSender.assertConfigured).toHaveBeenCalledTimes(1);
  });

  it('keeps the account recoverable when verification email delivery fails', async () => {
    const user: UserRecord = {
      id: 'user-id',
      email: 'person@example.com',
      displayName: 'person',
      passwordHash: 'password-hash',
      emailVerified: false,
      emailVerificationHash: 'verification-hash',
      emailVerificationExpiresAt: new Date(),
      storageMode: null,
      systemRole: 'user',
      mustChangePassword: false,
      createdAt: new Date(),
    };
    const users = {} as unknown as UserRepository;
    const registrations = {
      register: jest.fn().mockResolvedValue(user),
    } as unknown as AccountRegistrationRepository;
    const workspaces = {
      findMembershipRole: jest.fn().mockResolvedValue(null),
    } as unknown as WorkspaceRepository;
    const cryptography = {
      hashPassword: jest.fn().mockResolvedValue('password-hash'),
      hashToken: jest.fn((token: string) => `hashed:${token}`),
      generateToken: jest.fn().mockReturnValue('verification-token'),
    } as unknown as Cryptography;
    const jwtService = { signAsync: jest.fn() } as unknown as JwtService;
    const configService = {
      get: jest.fn((_key: string, fallback: string) => fallback),
    } as unknown as ConfigService;
    const emailSender = {
      assertConfigured: jest.fn(),
      sendVerificationEmail: jest
        .fn()
        .mockRejectedValue(new Error('SMTP unavailable')),
      sendInvitationEmail: jest.fn(),
      sendTestEmail: jest.fn(),
    };
    const logger = jest.spyOn(Logger.prototype, 'error').mockImplementation();

    try {
      const service = new AuthService(
        users,
        registrations,
        workspaces,
        cryptography,
        jwtService,
        configService,
        emailSender,
      );
      const result = await service.register({
        email: user.email,
        password: 'a-secure-account-password',
      });

      expect(result.data).toMatchObject({
        email: user.email,
        emailVerificationRequired: true,
        verificationEmailSent: false,
      });
      expect(result.message).toContain('Request a fresh link');
      expect(registrations.register).toHaveBeenCalledTimes(1);
      expect(logger).toHaveBeenCalledWith(
        'Account created, but the verification email could not be sent.',
        expect.any(String),
      );
    } finally {
      logger.mockRestore();
    }
  });
});

describe('AuthService email verification', () => {
  const createUser = (
    overrides: Partial<UserRecord> = {},
  ): UserRecord => ({
    id: 'user-id',
    email: 'user@example.com',
    displayName: 'user',
    passwordHash: 'password-hash',
    emailVerified: false,
    emailVerificationHash: 'verification-hash',
    emailVerificationExpiresAt: new Date(Date.now() + 60_000),
    storageMode: null,
    systemRole: 'user',
    mustChangePassword: false,
    createdAt: new Date(),
    ...overrides,
  });

  function createService(user: UserRecord) {
    const users = {
      findByEmailWithPassword: jest.fn().mockResolvedValue(user),
      findByEmail: jest.fn().mockResolvedValue(user),
      consumeEmailVerificationToken: jest.fn().mockResolvedValue(true),
      save: jest.fn().mockResolvedValue(user),
    } as unknown as UserRepository;
    const registrations = {
      register: jest.fn(),
    } as unknown as AccountRegistrationRepository;
    const workspaces = {
      findMembershipRole: jest.fn().mockResolvedValue(null),
    } as unknown as WorkspaceRepository;
    const cryptography = {
      verifyPassword: jest.fn().mockResolvedValue(true),
      hashToken: jest.fn((token: string) => `hashed:${token}`),
      generateToken: jest.fn().mockReturnValue('new-verification-token'),
    } as unknown as Cryptography;
    const jwtService = {
      signAsync: jest.fn().mockResolvedValue('session-token'),
    } as JwtService;
    const configService = {
      get: jest.fn((_key: string, fallback: string) => fallback),
    } as unknown as ConfigService;
    const emailSender = {
      assertConfigured: jest.fn(),
      sendVerificationEmail: jest.fn().mockResolvedValue({
        recipient: user.email,
      }),
      sendInvitationEmail: jest.fn(),
      sendTestEmail: jest.fn(),
    };

    return {
      service: new AuthService(
        users,
        registrations,
        workspaces,
        cryptography,
        jwtService,
        configService,
        emailSender,
      ),
      users,
      cryptography,
      jwtService,
      emailSender,
    };
  }

  it('blocks unverified users from signing in', async () => {
    const { service, jwtService } = createService(createUser());

    const result = await service.login({
      email: 'user@example.com',
      password: 'valid-password',
    });

    expect(result.isSuccess).toBe(false);
    expect(result.message).toContain('Verify your email address');
    expect(jwtService.signAsync).not.toHaveBeenCalled();
  });

  it('allows system administrators to sign in without email verification', async () => {
    const { service } = createService(
      createUser({ systemRole: 'system_admin' }),
    );

    const result = await service.login({
      email: 'user@example.com',
      password: 'valid-password',
    });

    expect(result.isSuccess).toBe(true);
    expect(result.data?.user.role).toBe('system_admin');
  });

  it('consumes a valid email verification token once', async () => {
    const { service, users } = createService(createUser());

    const result = await service.verifyEmail('verification-token');

    expect(users.consumeEmailVerificationToken).toHaveBeenCalledWith(
      'hashed:verification-token',
      expect.any(Date),
    );
    expect(result.data).toEqual({ emailVerified: true });
  });

  it('resends a fresh verification link for an unverified account', async () => {
    const { service, emailSender, users } = createService(createUser());

    const result = await service.resendEmailVerification('USER@example.com');

    expect(users.save).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'user-id',
        emailVerificationHash: 'hashed:new-verification-token',
      }),
    );
    expect(emailSender.sendVerificationEmail).toHaveBeenCalledWith(
      'user@example.com',
      'http://localhost:210/verify-email?token=new-verification-token',
    );
    expect(result.data).toEqual({ accepted: true });
  });
});
