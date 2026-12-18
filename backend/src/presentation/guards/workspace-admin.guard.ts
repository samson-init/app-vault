import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import {
  WORKSPACE_REPOSITORY,
  type WorkspaceRepository,
} from '@/application/ports/workspace.repository';
import type { AuthenticatedRequest } from './auth.guard';

@Injectable()
export class WorkspaceAdminGuard implements CanActivate {
  constructor(
    @Inject(WORKSPACE_REPOSITORY)
    private readonly workspaces: WorkspaceRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const membership = await this.workspaces.findPrimaryMembership(
      request.userId,
    );
    if (
      !membership ||
      (membership.role !== 'owner' && membership.role !== 'admin')
    ) {
      throw new ForbiddenException(
        'Workspace administrator access is required.',
      );
    }
    request.workspaceId = membership.workspaceId;
    request.workspaceRole = membership.role;
    return true;
  }
}
