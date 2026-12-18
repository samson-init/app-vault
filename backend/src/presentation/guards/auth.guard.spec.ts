jest.mock('@nestjs/jwt', () => ({
  JwtService: class JwtService {},
}));

import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { UserRepository } from '@/application/ports/user.repository';
import { AuthGuard } from './auth.guard';

function createContext() {
  const request = {
    headers: { authorization: 'Bearer access-token' },
    path: '/api/v1/vault',
  };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as ExecutionContext;
  return { context, request };
}

describe('AuthGuard email verification', () => {
  it('rejects existing sessions for unverified standard users', async () => {
    const jwtService = {
      verifyAsync: jest.fn().mockResolvedValue({
        sub: 'user-id',
        email: 'user@example.com',
      }),
    } as unknown as JwtService;
    const users = {
      findAuthUserById: jest.fn().mockResolvedValue({
        id: 'user-id',
        systemRole: 'user',
        mustChangePassword: false,
        emailVerified: false,
      }),
    } as unknown as UserRepository;
    const { context } = createContext();
    const guard = new AuthGuard(jwtService, users);

    await expect(guard.canActivate(context)).rejects.toThrow(
      new UnauthorizedException(
        'Verify your email address before continuing.',
      ),
    );
  });

  it('does not require email verification for system administrators', async () => {
    const jwtService = {
      verifyAsync: jest.fn().mockResolvedValue({
        sub: 'admin-id',
        email: 'admin@example.com',
      }),
    } as unknown as JwtService;
    const users = {
      findAuthUserById: jest.fn().mockResolvedValue({
        id: 'admin-id',
        systemRole: 'system_admin',
        mustChangePassword: false,
        emailVerified: false,
      }),
    } as unknown as UserRepository;
    const { context, request } = createContext();
    const guard = new AuthGuard(jwtService, users);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request).toMatchObject({ systemRole: 'system_admin' });
  });
});
