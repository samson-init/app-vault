import {
  Body,
  Controller,
  Get,
  Logger,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request as ExpressRequest } from 'express';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import {
  AuthService,
  type LoginInput,
  type RegisterInput,
} from '@/application/usecase/auth/auth.service';
import {
  AuthGuard,
  type AuthenticatedRequest,
} from '@/presentation/guards/auth.guard';
import { ZodValidationPipe } from '@/presentation/pipes/zod-validation.pipe';
import { AdminService } from '@/application/usecase/admin/admin.service';

const loginBodySchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(200),
});
const verifyEmailBodySchema = z
  .object({ token: z.string().trim().min(1).max(256) })
  .strict();
const resendEmailVerificationBodySchema = z
  .object({ email: z.string().trim().email().max(320) })
  .strict();
const resetRequestSchema = z
  .object({ accountPassword: z.string().min(1).max(200) })
  .strict();
const resetConfirmSchema = z
  .object({
    challengeId: z.string().uuid(),
    verificationCode: z.string().regex(/^\d{6}$/),
  })
  .strict();

@Controller('api/v1/auth')
@ApiTags('Authentication')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly authService: AuthService,
    private readonly adminService: AdminService,
  ) {}

  @Post('register')
  @ApiOperation({ summary: 'Register an account' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['password'],
      properties: {
        email: {
          type: 'string',
          format: 'email',
          description:
            'Required for standard registration; omitted for invitation registration.',
        },
        password: { type: 'string', minLength: 12, maxLength: 200 },
        inviteCode: {
          type: 'string',
          description:
            'When provided, the account email is derived from the valid invitation.',
        },
      },
    },
  })
  register(
    @Body()
    body: {
      email?: string;
      password?: string;
      inviteCode?: string;
    },
  ) {
    return this.authService.register({
      email: body.email ?? '',
      password: body.password ?? '',
      inviteCode: body.inviteCode,
    } satisfies RegisterInput);
  }

  @Post('login')
  @ApiOperation({ summary: 'Sign in and receive a JWT access token' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', format: 'email' },
        password: { type: 'string' },
      },
    },
  })
  async login(
    @Req() request: ExpressRequest,
    @Body(new ZodValidationPipe(loginBodySchema)) body: LoginInput,
  ) {
    const result = await this.authService.login(body);
    const userId = result.isSuccess && result.data ? result.data.user.id : null;
    try {
      const userAgent = request.headers['user-agent'];
      await this.adminService.recordLogin({
        userId,
        email: body.email,
        successful: result.isSuccess,
        ipAddress: request.ip || request.socket.remoteAddress || 'unknown',
        device: Array.isArray(userAgent)
          ? userAgent.join(' ')
          : userAgent || 'Unknown device',
      });
    } catch (cause) {
      this.logger.error(
        'Could not persist a login audit record.',
        cause instanceof Error ? cause.stack : undefined,
      );
    }
    return result;
  }

  @UseGuards(AuthGuard)
  @Post('vault-passphrase-reset/request')
  @ApiBearerAuth('bearer')
  @ApiOperation({
    summary: 'Request a one-time code for a destructive vault passphrase reset',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['accountPassword'],
      properties: {
        accountPassword: { type: 'string', minLength: 1, maxLength: 200 },
      },
    },
  })
  requestVaultPassphraseReset(
    @Req() request: AuthenticatedRequest,
    @Body(new ZodValidationPipe(resetRequestSchema))
    body: z.infer<typeof resetRequestSchema>,
  ) {
    return this.adminService.requestVaultPassphraseReset(
      request.userId,
      body.accountPassword,
    );
  }

  @UseGuards(AuthGuard)
  @Post('vault-passphrase-reset/confirm')
  @ApiBearerAuth('bearer')
  @ApiOperation({
    summary:
      'Confirm a one-time code and remove the encrypted server-side vault',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['challengeId', 'verificationCode'],
      properties: {
        challengeId: { type: 'string', format: 'uuid' },
        verificationCode: { type: 'string', pattern: '^\\d{6}$' },
      },
    },
  })
  confirmVaultPassphraseReset(
    @Req() request: AuthenticatedRequest,
    @Body(new ZodValidationPipe(resetConfirmSchema))
    body: z.infer<typeof resetConfirmSchema>,
  ) {
    return this.adminService.confirmVaultPassphraseReset(
      request.userId,
      body.challengeId,
      body.verificationCode,
    );
  }

  @UseGuards(AuthGuard)
  @Get('me')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Get the signed-in user profile' })
  profile(@Req() request: AuthenticatedRequest) {
    return this.authService.profile(request.userId);
  }

  @Post('verify-email')
  @ApiOperation({ summary: 'Verify an account using its single-use email link' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['token'],
      properties: { token: { type: 'string' } },
    },
  })
  verifyEmail(
    @Body(new ZodValidationPipe(verifyEmailBodySchema))
    body: z.infer<typeof verifyEmailBodySchema>,
  ) {
    return this.authService.verifyEmail(body.token);
  }

  @Post('verification/resend')
  @ApiOperation({
    summary: 'Resend a verification email without revealing account status',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email'],
      properties: { email: { type: 'string', format: 'email' } },
    },
  })
  resendEmailVerification(
    @Body(new ZodValidationPipe(resendEmailVerificationBodySchema))
    body: z.infer<typeof resendEmailVerificationBodySchema>,
  ) {
    return this.authService.resendEmailVerification(body.email);
  }

  @UseGuards(AuthGuard)
  @Post('password')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Change the signed-in user password' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['currentPassword', 'newPassword'],
      properties: {
        currentPassword: { type: 'string' },
        newPassword: { type: 'string', minLength: 12, maxLength: 200 },
      },
    },
  })
  changePassword(
    @Req() request: AuthenticatedRequest,
    @Body() body: { currentPassword?: string; newPassword?: string },
  ) {
    return this.authService.changePassword(
      request.userId,
      body.currentPassword ?? '',
      body.newPassword ?? '',
    );
  }
}
