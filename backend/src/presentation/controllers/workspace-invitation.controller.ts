import { Body, Controller, Header, Post } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { WorkspaceService } from '@/application/usecase/workspace/workspace.service';
import { ZodValidationPipe } from '@/presentation/pipes/zod-validation.pipe';

const invitationLookupSchema = z
  .object({ invitationCode: z.string().trim().min(1).max(256) })
  .strict();

@Controller('api/v1/workspace/invitations')
@ApiTags('Workspace invitations')
export class WorkspaceInvitationController {
  constructor(private readonly workspaceService: WorkspaceService) {}

  @Post('lookup')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Get the invited email for a valid registration invitation',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['invitationCode'],
      properties: {
        invitationCode: { type: 'string', minLength: 1, maxLength: 256 },
      },
    },
  })
  lookup(
    @Body(new ZodValidationPipe(invitationLookupSchema))
    body: z.infer<typeof invitationLookupSchema>,
  ) {
    return this.workspaceService.getInvitationForRegistration(
      body.invitationCode,
    );
  }
}
