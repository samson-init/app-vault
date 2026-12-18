import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  ACCOUNT_REGISTRATION_REPOSITORY,
} from '@/application/ports/account-registration.repository';
import {
  ADMIN_REPOSITORY,
} from '@/application/ports/admin.repository';
import {
  USER_REPOSITORY,
} from '@/application/ports/user.repository';
import {
  USER_ROLE_REPOSITORY,
} from '@/application/ports/user-role.repository';
import {
  VAULT_REPOSITORY,
} from '@/application/ports/vault.repository';
import {
  WORKSPACE_REPOSITORY,
} from '@/application/ports/workspace.repository';
import {
  TypeOrmUser,
  TypeOrmUserRoleAssignment,
  TypeOrmUserSettings,
  TypeOrmVaultRecord,
  TypeOrmWorkspace,
  TypeOrmWorkspaceInvitation,
  TypeOrmWorkspaceMember,
  TypeOrmWorkspaceProject,
  TypeOrmWorkspaceProjectMember,
  UserRole,
  TypeOrmAuditLog,
  TypeOrmLogRetentionPolicy,
  TypeOrmVaultPassphraseResetChallenge,
  TypeOrmWorkspaceUsageReport,
} from './entities';
import { TypeOrmAccountRegistrationRepository } from './repositories/account-registration.repository';
import { TypeOrmUserRepository } from './repositories/user.repository';
import { TypeOrmVaultRepository } from './repositories/vault.repository';
import { TypeOrmWorkspaceRepository } from './repositories/workspace.repository';
import { TypeOrmUserRoleRepository } from '@/infrastructure/persistence/typeorm/repositories/user-role.repository';
import { TypeOrmAdminRepository } from './repositories/admin.repository';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const databaseUrl = config.get<string>('DATABASE_URL');
        if (!databaseUrl)
          throw new Error(
            'DATABASE_URL must be configured before starting the API.',
          );
        return {
          type: 'postgres' as const,
          url: databaseUrl,
          entities: [
            TypeOrmUser,
            TypeOrmUserSettings,
            TypeOrmUserRoleAssignment,
            TypeOrmVaultRecord,
            TypeOrmWorkspace,
            TypeOrmWorkspaceMember,
            TypeOrmWorkspaceInvitation,
            TypeOrmWorkspaceProject,
            TypeOrmWorkspaceProjectMember,
            UserRole,
            TypeOrmAuditLog,
            TypeOrmLogRetentionPolicy,
            TypeOrmVaultPassphraseResetChallenge,
            TypeOrmWorkspaceUsageReport,
          ],
          migrations: [__dirname + '/migrations/*{.js,.ts}'],
          synchronize: false,
          ssl:
            config.get<string>('DATABASE_SSL') === 'true'
              ? { rejectUnauthorized: true }
              : false,
          retryAttempts: 3,
          retryDelay: 2000,
          logging: false,
        };
      },
    }),
    TypeOrmModule.forFeature([
      TypeOrmUser,
      TypeOrmUserSettings,
      TypeOrmUserRoleAssignment,
      TypeOrmVaultRecord,
      TypeOrmWorkspace,
      TypeOrmWorkspaceMember,
      TypeOrmWorkspaceInvitation,
      TypeOrmWorkspaceProject,
      TypeOrmWorkspaceProjectMember,
      UserRole,
      TypeOrmAuditLog,
      TypeOrmLogRetentionPolicy,
      TypeOrmVaultPassphraseResetChallenge,
      TypeOrmWorkspaceUsageReport,
    ]),
  ],
  providers: [
    TypeOrmUserRepository,
    TypeOrmAccountRegistrationRepository,
    TypeOrmWorkspaceRepository,
    TypeOrmVaultRepository,
    TypeOrmUserRoleRepository,
    TypeOrmAdminRepository,
    { provide: USER_REPOSITORY, useExisting: TypeOrmUserRepository },
    {
      provide: ACCOUNT_REGISTRATION_REPOSITORY,
      useExisting: TypeOrmAccountRegistrationRepository,
    },
    { provide: WORKSPACE_REPOSITORY, useExisting: TypeOrmWorkspaceRepository },
    { provide: VAULT_REPOSITORY, useExisting: TypeOrmVaultRepository },
    { provide: USER_ROLE_REPOSITORY, useExisting: TypeOrmUserRoleRepository },
    { provide: ADMIN_REPOSITORY, useExisting: TypeOrmAdminRepository },
  ],
  exports: [
    USER_REPOSITORY,
    ACCOUNT_REGISTRATION_REPOSITORY,
    WORKSPACE_REPOSITORY,
    VAULT_REPOSITORY,
    USER_ROLE_REPOSITORY,
    ADMIN_REPOSITORY,
  ],
})
export class TypeOrmPersistenceModule {}
