import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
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
  AUDIT_DEFAULT_PAGE_SIZE,
  AUDIT_MAX_PAGE_SIZE,
  MAX_RETENTION_DAYS,
} from '@/config/admin.constants';
import { AdminService } from '@/application/usecase/admin/admin.service';
import {
  EMAIL_SENDER,
  type EmailSender,
} from '@/application/ports/email-sender';
import {
  AuthGuard,
  type AuthenticatedRequest,
} from '@/presentation/guards/auth.guard';
import { SystemAdminGuard } from '@/presentation/guards/system-admin.guard';
import { ZodValidationPipe } from '@/presentation/pipes/zod-validation.pipe';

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

const organizationIdSchema = z.string().uuid();
const systemAdministratorSchema = z
  .object({
    email: z.string().trim().email().max(320),
    currentPassword: z.string().min(1).max(200),
  })
  .strict();
const revokeAdministratorSchema = z
  .object({ currentPassword: z.string().min(1).max(200) })
  .strict();
const retentionSchema = z
  .object({
    enabled: z.boolean(),
    retentionDays: z.number().int().min(1).max(MAX_RETENTION_DAYS),
  })
  .strict();
const memberStatusSchema = z
  .object({
    status: z.enum(['active', 'suspended']),
    currentPassword: z.string().min(1).max(200),
  })
  .strict();
const memberRoleSchema = z
  .object({
    role: z.enum(['admin', 'member', 'developer', 'product_owner', 'product_manager']),
    currentPassword: z.string().min(1).max(200),
  })
  .strict();
const memberRemovalSchema = z
  .object({ currentPassword: z.string().min(1).max(200) })
  .strict();
const testEmailSchema = z
  .object({ recipient: z.string().trim().email().max(320) })
  .strict();

@Controller('api/v1/admin')
@UseGuards(AuthGuard, SystemAdminGuard)
@ApiTags('System administration')
@ApiBearerAuth('bearer')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    @Inject(EMAIL_SENDER) private readonly emailSender: EmailSender,
  ) {}

  @Post('email/test')
  @ApiOperation({
    summary:
      'Send a test email to a recipient using the configured Gmail account',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['recipient'],
      properties: { recipient: { type: 'string', format: 'email' } },
    },
  })
  sendTestEmail(
    @Body(new ZodValidationPipe(testEmailSchema))
    body: z.infer<typeof testEmailSchema>,
  ) {
    return this.emailSender.sendTestEmail(body.recipient);
  }

  @Get('organizations')
  @ApiOperation({ summary: 'List organizations for the system console' })
  listOrganizations() {
    return this.adminService.listOrganizations();
  }

  @Get('system-administrators')
  @ApiOperation({ summary: 'List active system administrators' })
  listSystemAdministrators() {
    return this.adminService.listSystemAdministrators();
  }

  @Post('system-administrators')
  @ApiOperation({ summary: 'Grant system administrator access to an account' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email', 'currentPassword'],
      properties: {
        email: { type: 'string', format: 'email' },
        currentPassword: { type: 'string', minLength: 1, maxLength: 200 },
      },
    },
  })
  assignSystemAdministrator(
    @Req() request: AuthenticatedRequest,
    @Body(new ZodValidationPipe(systemAdministratorSchema))
    body: z.infer<typeof systemAdministratorSchema>,
  ) {
    return this.adminService.assignSystemAdministrator(
      request.userId,
      body.currentPassword,
      body.email,
    );
  }

  @Delete('system-administrators/:userId')
  @ApiOperation({ summary: 'Revoke system administrator access' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['currentPassword'],
      properties: {
        currentPassword: { type: 'string', minLength: 1, maxLength: 200 },
      },
    },
  })
  revokeSystemAdministrator(
    @Req() request: AuthenticatedRequest,
    @Param('userId', new ZodValidationPipe(organizationIdSchema))
    userId: string,
    @Body(new ZodValidationPipe(revokeAdministratorSchema))
    body: z.infer<typeof revokeAdministratorSchema>,
  ) {
    return this.adminService.revokeSystemAdministrator(
      request.userId,
      body.currentPassword,
      userId,
    );
  }

  @Get('organizations/:organizationId/audit-logs')
  @ApiOperation({ summary: 'List audit records for an organization' })
  listOrganizationAuditLogs(
    @Param('organizationId', new ZodValidationPipe(organizationIdSchema))
    organizationId: string,
    @Query(new ZodValidationPipe(auditQuerySchema))
    query: z.infer<typeof auditQuerySchema>,
  ) {
    return this.adminService.listAuditLogs(query, organizationId);
  }

  @Get('organizations/:organizationId')
  @ApiOperation({ summary: 'Get organization metrics and member access' })
  getOrganizationDetails(
    @Param('organizationId', new ZodValidationPipe(organizationIdSchema))
    organizationId: string,
  ) {
    return this.adminService.getOrganizationDetails(organizationId);
  }

  @Patch('organizations/:organizationId/members/:userId/status')
  @ApiOperation({ summary: 'Suspend or restore one organization membership' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['status', 'currentPassword'],
      properties: {
        status: { type: 'string', enum: ['active', 'suspended'] },
        currentPassword: { type: 'string', minLength: 1, maxLength: 200 },
      },
    },
  })
  setOrganizationMemberStatus(
    @Req() request: AuthenticatedRequest,
    @Param('organizationId', new ZodValidationPipe(organizationIdSchema))
    organizationId: string,
    @Param('userId', new ZodValidationPipe(organizationIdSchema))
    userId: string,
    @Body(new ZodValidationPipe(memberStatusSchema))
    body: z.infer<typeof memberStatusSchema>,
  ) {
    return this.adminService.setOrganizationMemberStatus(
      request.userId,
      body.currentPassword,
      organizationId,
      userId,
      body.status,
    );
  }

  @Patch('organizations/:organizationId/members/:userId/role')
  @ApiOperation({ summary: 'Update a member role within one organization' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['role', 'currentPassword'],
      properties: {
        role: { type: 'string', enum: ['admin', 'member', 'developer', 'product_owner', 'product_manager'] },
        currentPassword: { type: 'string', minLength: 1, maxLength: 200 },
      },
    },
  })
  updateOrganizationMemberRole(
    @Req() request: AuthenticatedRequest,
    @Param('organizationId', new ZodValidationPipe(organizationIdSchema))
    organizationId: string,
    @Param('userId', new ZodValidationPipe(organizationIdSchema))
    userId: string,
    @Body(new ZodValidationPipe(memberRoleSchema))
    body: z.infer<typeof memberRoleSchema>,
  ) {
    return this.adminService.updateOrganizationMemberRole(
      request.userId,
      body.currentPassword,
      organizationId,
      userId,
      body.role,
    );
  }

  @Delete('organizations/:organizationId/members/:userId')
  @ApiOperation({ summary: 'Remove a member from one organization' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['currentPassword'],
      properties: {
        currentPassword: { type: 'string', minLength: 1, maxLength: 200 },
      },
    },
  })
  removeOrganizationMember(
    @Req() request: AuthenticatedRequest,
    @Param('organizationId', new ZodValidationPipe(organizationIdSchema))
    organizationId: string,
    @Param('userId', new ZodValidationPipe(organizationIdSchema))
    userId: string,
    @Body(new ZodValidationPipe(memberRemovalSchema))
    body: z.infer<typeof memberRemovalSchema>,
  ) {
    return this.adminService.removeOrganizationMember(
      request.userId,
      body.currentPassword,
      organizationId,
      userId,
    );
  }

  @Get('log-retention')
  @ApiOperation({ summary: 'Get global audit log retention settings' })
  getLogRetention(@Req() request: AuthenticatedRequest) {
    return this.adminService.getLogRetention('system', null, request.userId);
  }

  @Put('log-retention')
  @ApiOperation({ summary: 'Set global audit log retention settings' })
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
    return this.adminService.saveLogRetention(
      'system',
      null,
      request.userId,
      body,
    );
  }
}
