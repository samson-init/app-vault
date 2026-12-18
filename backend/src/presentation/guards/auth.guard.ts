import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { Inject } from '@nestjs/common';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '@/application/ports/user.repository';

export interface AuthenticatedRequest extends Request {
  userId: string;
  email: string;
  systemRole: 'user' | 'system_admin';
  workspaceId?: string;
  workspaceRole?:
    | 'owner'
    | 'admin'
    | 'member'
    | 'developer'
    | 'product_owner'
    | 'product_manager';
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const token = authorization?.startsWith('Bearer ')
      ? authorization.slice(7)
      : '';
    if (!token) throw new UnauthorizedException('Sign in to continue.');

    try {
      const payload = await this.jwtService.verifyAsync<{
        sub: string;
        email: string;
      }>(token);
      if (!payload.sub || !payload.email)
        throw new UnauthorizedException('Invalid session.');
      const user = await this.users.findAuthUserById(payload.sub);
      if (!user) throw new UnauthorizedException('Account no longer exists.');
      if (!user.emailVerified && user.systemRole !== 'system_admin') {
        throw new UnauthorizedException(
          'Verify your email address before continuing.',
        );
      }
      if (
        user.mustChangePassword &&
        !request.path.endsWith('/auth/password') &&
        !request.path.endsWith('/auth/me')
      ) {
        throw new ForbiddenException('Change your password before continuing.');
      }
      request.userId = payload.sub;
      request.email = payload.email;
      request.systemRole = user.systemRole;
      return true;
    } catch (cause) {
      if (
        cause instanceof UnauthorizedException ||
        cause instanceof ForbiddenException
      )
        throw cause;
      throw new UnauthorizedException(
        'Your session expired. Please sign in again.',
      );
    }
  }
}
