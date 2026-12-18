import {
  Body,
  Controller,
  Get,
  Param,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AuthGuard,
  type AuthenticatedRequest,
} from '@/presentation/guards/auth.guard';
import { VaultService } from '@/application/usecase/vault/vault.service';

@Controller('api/v1/vault')
@UseGuards(AuthGuard)
@ApiTags('Vault')
@ApiBearerAuth('bearer')
export class VaultController {
  constructor(private readonly vaultService: VaultService) {}

  @Get()
  @ApiOperation({ summary: 'Get the current encrypted vault envelope' })
  getVault(@Req() request: AuthenticatedRequest) {
    return this.vaultService.getEnvelope(request.userId);
  }

  @Get('projects')
  @ApiOperation({ summary: 'List project vault envelopes' })
  getProjectVaults(@Req() request: AuthenticatedRequest) {
    return this.vaultService.getProjectEnvelopes(request.userId);
  }

  @Put('projects/:projectId')
  @ApiOperation({ summary: 'Save an encrypted project vault envelope' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['storageMode', 'envelope'],
      properties: {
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
  saveProjectVault(
    @Req() request: AuthenticatedRequest,
    @Param('projectId') projectId: string,
    @Body() body: { storageMode?: string; envelope?: unknown },
  ) {
    return this.vaultService.saveProjectEnvelope(
      request.userId,
      projectId,
      body.storageMode ?? '',
      body.envelope,
    );
  }

  @Put()
  @ApiOperation({ summary: 'Save the encrypted vault envelope' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['envelope'],
      properties: {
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
  saveVault(
    @Req() request: AuthenticatedRequest,
    @Body() body: { envelope?: unknown },
  ) {
    return this.vaultService.saveEnvelope(request.userId, body.envelope);
  }
}
