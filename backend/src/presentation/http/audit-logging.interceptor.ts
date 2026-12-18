import {
  Injectable,
  Logger,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { catchError, concatMap, from, map, of, throwError } from 'rxjs';
import { AdminService } from '@/application/usecase/admin/admin.service';
import type { AuthenticatedRequest } from '@/presentation/guards/auth.guard';

@Injectable()
export class AuditLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditLoggingInterceptor.name);

  constructor(private readonly adminService: AdminService) {}

  intercept(context: ExecutionContext, next: CallHandler) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const response = context.switchToHttp().getResponse<Response>();
    if (!request.userId) return next.handle();

    return next.handle().pipe(
      concatMap((result: unknown) => {
        const successful =
          this.isSuccessfulResult(result) && response.statusCode < 400;
        return from(
          this.adminService.recordActivity(
            request.userId,
            this.toContext(request, successful ? 'success' : 'failure'),
          ),
        ).pipe(
          catchError((cause: unknown) => {
            this.logAuditWriteFailure(cause);
            return of(undefined);
          }),
          map(() => result),
        );
      }),
      catchError((cause: unknown) =>
        from(
          this.adminService.recordActivity(
            request.userId,
            this.toContext(request, 'failure'),
          ),
        ).pipe(
          catchError((auditCause: unknown) => {
            this.logAuditWriteFailure(auditCause);
            return of(undefined);
          }),
          concatMap(() => throwError(() => cause)),
        ),
      ),
    );
  }

  private isSuccessfulResult(result: unknown): boolean {
    if (
      typeof result !== 'object' ||
      result === null ||
      !('isSuccess' in result)
    ) {
      return true;
    }
    return result.isSuccess !== false;
  }

  private toContext(request: Request, outcome: 'success' | 'failure') {
    const action = `${request.method} ${request.path}`.slice(0, 512);
    const organizationId = request.params?.organizationId;
    return {
      action,
      outcome,
      ipAddress: request.ip || request.socket.remoteAddress || 'unknown',
      device: request.headers['user-agent']?.slice(0, 512) || 'Unknown device',
      ...(typeof organizationId === 'string'
        ? { workspaceId: organizationId }
        : {}),
    };
  }

  private logAuditWriteFailure(cause: unknown): void {
    this.logger.error(
      'Could not persist an authenticated activity audit record.',
      cause instanceof Error ? cause.stack : undefined,
    );
  }
}
