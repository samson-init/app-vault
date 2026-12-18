import { AuthUserService } from '@/application/usecase/auth/auth.user.service';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createUserRoleSchema,
  type CreateUserRoleDto,
  type UpdateUserRoleDto,
  updateUserRoleSchema,
  userRoleIdSchema,
} from '@/presentation/dto/user-role.dto';
import { ZodValidationPipe } from '@/presentation/pipes/zod-validation.pipe';
import { AuthGuard } from '@/presentation/guards/auth.guard';
import { SystemAdminGuard } from '@/presentation/guards/system-admin.guard';

@Controller('api/v1/auth')
@UseGuards(AuthGuard, SystemAdminGuard)
@ApiTags('User Roles')
@ApiBearerAuth('bearer')
export class AuthUserController {
  constructor(private readonly authUserService: AuthUserService) {}

  @Get('roles')
  @ApiOperation({ summary: 'Get all user roles' })
  getAllUserRoles() {
    return this.authUserService.getAllUserRoles();
  }

  @Post('roles')
  @ApiOperation({ summary: 'Create a new user role' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['name', 'description', 'scope'],
      properties: {
        name: { type: 'string', minLength: 1, maxLength: 100 },
        description: { type: 'string', minLength: 1, maxLength: 256 },
        scope: { type: 'string', enum: ['system', 'workspace'] },
      },
    },
  })
  createUserRole(
    @Body(new ZodValidationPipe(createUserRoleSchema))
    body: CreateUserRoleDto,
  ) {
    return this.authUserService.createUserRole(body);
  }

  @Patch('roles/:id')
  @ApiOperation({ summary: 'Update a user role' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', minLength: 1, maxLength: 100 },
        description: { type: 'string', minLength: 1, maxLength: 256 },
        scope: { type: 'string', enum: ['system', 'workspace'] },
      },
      minProperties: 1,
    },
  })
  updateUserRole(
    @Param('id', new ZodValidationPipe(userRoleIdSchema)) id: string,
    @Body(new ZodValidationPipe(updateUserRoleSchema))
    body: UpdateUserRoleDto,
  ) {
    return this.authUserService.updateUserRole(id, body);
  }

  @Delete('roles/:id')
  @ApiOperation({ summary: 'Delete a user role' })
  deleteUserRole(
    @Param('id', new ZodValidationPipe(userRoleIdSchema)) id: string,
  ) {
    return this.authUserService.deleteUserRole(id);
  }
}
