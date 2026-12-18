import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '@/application/ports/user.repository';
import type { AuthenticatedRequest } from './auth.guard';

@Injectable()
export class SystemAdminGuard implements CanActivate {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = await this.users.findAuthUserById(request.userId);
    if (!user || user.systemRole !== 'system_admin') {
      throw new ForbiddenException('System administrator access is required.');
    }
    request.systemRole = user.systemRole;
    return true;
  }
}
