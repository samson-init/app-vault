import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import {
  AuthGuard,
  type AuthenticatedRequest,
} from '@/presentation/guards/auth.guard';
import { WorkspaceService } from '@/application/usecase/workspace/workspace.service';
import { AdminService } from '@/application/usecase/admin/admin.service';
import { WorkspaceAdminGuard } from '@/presentation/guards/workspace-admin.guard';
import { ZodValidationPipe } from '@/presentation/pipes/zod-validation.pipe';
import {
  AUDIT_DEFAULT_PAGE_SIZE,
  AUDIT_MAX_PAGE_SIZE,
  MAX_ORGANIZATION_USAGE_COUNT,
  MAX_RETENTION_DAYS,
} from '@/config/admin.constants';

const acceptInvitationSchema = z
  .object({
    invitationCode: z.string().trim().min(1).max(256),
  })
  .strict();
const projectInvitationSchema = z
  .object({
    email: z.string().trim().email().max(320),
    projectId: z.string().uuid(),
    projectName: z.string().trim().min(1).max(120),
    role: z.enum(['admin', 'member', 'developer', 'product_owner', 'product_manager']),
    storageMode: z.enum(['cloud', 'hybrid']),
    envelope: z
      .object({
        salt: z.string().min(1).max(256),
        iv: z.string().min(1).max(256),
        ciphertext: z.string().min(1).max(20_000_000),
      })
      .strict(),
  })
  .strict();
const memberRoleSchema = z
  .object({
    role: z.enum(['admin', 'member', 'developer', 'product_owner', 'product_manager']),
    currentPassword: z.string().min(1).max(200),
  })
  .strict();
const auditQuerySchema = z
  .object({
    category: z.enum(['login', 'activity']).default('login'),
    from: z.string().datetime({ offset: true }).optional(),
    to: z.string().datetime({ offset: true }).optional(),
    page: z.coerce.number().int().min(1).max(1_000_000).default(1),
    pageSize: z.coerce
      .number()
      .int()
      .min(1)
      .max(AUDIT_MAX_PAGE_SIZE)
      .default(AUDIT_DEFAULT_PAGE_SIZE),
  })
  .strict();
const retentionSchema = z
  .object({
    enabled: z.boolean(),
    retentionDays: z.number().int().min(1).max(MAX_RETENTION_DAYS),
  })
  .strict();
const usageReportSchema = z
  .object({
    projectCount: z.number().int().min(0).max(MAX_ORGANIZATION_USAGE_COUNT),
    environmentCount: z.number().int().min(0).max(MAX_ORGANIZATION_USAGE_COUNT),
    secretCount: z.number().int().min(0).max(MAX_ORGANIZATION_USAGE_COUNT),
  })
  .strict();

@Controller('api/v1/workspace')
@UseGuards(AuthGuard)
@ApiTags('Workspace')
@ApiBearerAuth('bearer')
export class WorkspaceController {
  constructor(
    private readonly workspaceService: WorkspaceService,
    private readonly adminService: AdminService,
  ) {}

  @Get('summary')
  @ApiOperation({ summary: 'Get the current workspace summary' })
  getSummary(@Req() request: AuthenticatedRequest) {
    return this.workspaceService.getSummary(request.userId);
  }

  @Get('members')
  @ApiOperation({ summary: 'List workspace members and pending invitations' })
  getMembers(@Req() request: AuthenticatedRequest) {
    return this.workspaceService.listMembers(request.userId);
  }

  @Put('usage')
  @ApiOperation({
    summary: 'Report client-calculated organization usage totals',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['projectCount', 'environmentCount', 'secretCount'],
      properties: {
        projectCount: {
          type: 'integer',
          minimum: 0,
          maximum: MAX_ORGANIZATION_USAGE_COUNT,
        },
        environmentCount: {
          type: 'integer',
          minimum: 0,
          maximum: MAX_ORGANIZATION_USAGE_COUNT,
        },
        secretCount: {
          type: 'integer',
          minimum: 0,
          maximum: MAX_ORGANIZATION_USAGE_COUNT,
        },
      },
    },
  })
  reportUsage(
    @Req() request: AuthenticatedRequest,
    @Body(new ZodValidationPipe(usageReportSchema))
    body: z.infer<typeof usageReportSchema>,
  ) {
    return this.adminService.saveOrganizationUsageReport(request.userId, body);
  }

  @Get('audit-logs')
  @UseGuards(WorkspaceAdminGuard)
  @ApiOperation({ summary: 'List audit records for the current workspace' })
  getAuditLogs(
    @Req() request: AuthenticatedRequest,
    @Query(new ZodValidationPipe(auditQuerySchema))
    query: z.infer<typeof auditQuerySchema>,
  ) {
    return this.adminService.listAuditLogs(query, this.workspaceId(request));
  }

  @Get('log-retention')
  @UseGuards(WorkspaceAdminGuard)
  @ApiOperation({ summary: 'Get current workspace audit retention settings' })
  getLogRetention(@Req() request: AuthenticatedRequest) {
    const workspaceId = this.workspaceId(request);
    return this.adminService.getLogRetention(
      `workspace:${workspaceId}`,
      workspaceId,
      request.userId,
    );
  }

  @Put('log-retention')
  @UseGuards(WorkspaceAdminGuard)
  @ApiOperation({ summary: 'Set current workspace audit retention settings' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['enabled', 'retentionDays'],
      properties: {
        enabled: { type: 'boolean' },
        retentionDays: {
          type: 'integer',
          minimum: 1,
          maximum: MAX_RETENTION_DAYS,
        },
      },
    },
  })
  saveLogRetention(
    @Req() request: AuthenticatedRequest,
    @Body(new ZodValidationPipe(retentionSchema))
    body: z.infer<typeof retentionSchema>,
  ) {
    const workspaceId = this.workspaceId(request);
    return this.adminService.saveLogRetention(
      `workspace:${workspaceId}`,
      workspaceId,
      request.userId,
      body,
    );
  }

  @Post('invitations')
  @UseGuards(WorkspaceAdminGuard)
  @ApiOperation({ summary: 'Create a workspace invitation' })
  @ApiBody({
    schema: {
      type: 'object',
      required: [
        'email',
        'projectId',
        'projectName',
        'role',
        'storageMode',
        'envelope',
      ],
      properties: {
        email: { type: 'string', format: 'email' },
        projectId: { type: 'string', format: 'uuid' },
        projectName: { type: 'string', minLength: 1, maxLength: 120 },
        role: {
          type: 'string',
          enum: ['admin', 'member', 'developer', 'product_owner', 'product_manager'],
        },
        storageMode: { type: 'string', enum: ['cloud', 'hybrid'] },
        envelope: {
          type: 'object',
          required: ['salt', 'iv', 'ciphertext'],
          properties: {
            salt: { type: 'string' },
            iv: { type: 'string' },
            ciphertext: { type: 'string' },
          },
        },
      },
    },
  })
  createInvitation(
    @Req() request: AuthenticatedRequest,
    @Body(new ZodValidationPipe(projectInvitationSchema))
    body: z.infer<typeof projectInvitationSchema>,
  ) {
    return this.workspaceService.createInvitation(request.userId, body);
  }

  @Patch('members/:userId/role')
  @UseGuards(WorkspaceAdminGuard)
  @ApiOperation({ summary: 'Update a workspace member role' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['role', 'currentPassword'],
      properties: {
        role: {
          type: 'string',
          enum: ['admin', 'member', 'developer', 'product_owner', 'product_manager'],
        },
        currentPassword: { type: 'string', minLength: 1, maxLength: 200 },
      },
    },
  })
  updateMemberRole(
    @Req() request: AuthenticatedRequest,
    @Param('userId', new ZodValidationPipe(z.string().uuid()))
    userId: string,
    @Body(new ZodValidationPipe(memberRoleSchema))
    body: z.infer<typeof memberRoleSchema>,
  ) {
    return this.adminService.updateOrganizationMemberRole(
      request.userId,
      body.currentPassword,
      this.workspaceId(request),
      userId,
      body.role,
    );
  }

  @Post('invitations/accept')
  @ApiOperation({ summary: 'Accept a workspace invitation' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['invitationCode'],
      properties: {
        invitationCode: { type: 'string', minLength: 1, maxLength: 256 },
      },
    },
  })
  acceptInvitation(
    @Req() request: AuthenticatedRequest,
    @Body(new ZodValidationPipe(acceptInvitationSchema))
    body: z.infer<typeof acceptInvitationSchema>,
  ) {
    return this.workspaceService.acceptInvitation(
      request.userId,
      request.email,
      body.invitationCode,
    );
  }

  private workspaceId(request: AuthenticatedRequest): string {
    if (!request.workspaceId) {
      throw new ForbiddenException(
        'Workspace administrator access is required.',
      );
    }
    return request.workspaceId;
  }
}
