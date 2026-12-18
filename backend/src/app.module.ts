import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule } from '@nestjs/config';
import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AuthController } from '@/presentation/controllers/auth/auth.controller';
import { AuthGuard } from '@/presentation/guards/auth.guard';
import { AuthService } from '@/application/usecase/auth/auth.service';
import { AppController } from '@/app.controller';
import { AppService } from '@/app.service';
import { VaultController } from '@/presentation/controllers/vault.controller';
import { VaultService } from '@/application/usecase/vault/vault.service';
import { WorkspaceController } from '@/presentation/controllers/workspace.controller';
import { WorkspaceInvitationController } from '@/presentation/controllers/workspace-invitation.controller';
import { WorkspaceService } from '@/application/usecase/workspace/workspace.service';
import { TypeOrmPersistenceModule } from '@/infrastructure/persistence/typeorm/typeorm-persistence.module';
import { CryptographyModule } from '@/infrastructure/security/cryptography.module';
import { AuthUserController } from '@/presentation/controllers/auth/auth.user-role.controller';
import { AuthUserService } from '@/application/usecase/auth/auth.user.service';
import { AdminController } from '@/presentation/controllers/admin.controller';
import { AdminService } from '@/application/usecase/admin/admin.service';
import { SystemAdminGuard } from '@/presentation/guards/system-admin.guard';
import { WorkspaceAdminGuard } from '@/presentation/guards/workspace-admin.guard';
import { AuditLoggingInterceptor } from '@/presentation/http/audit-logging.interceptor';
import { EmailModule } from '@/infrastructure/email/email.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmPersistenceModule,
    CryptographyModule,
    EmailModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET');
        if (!secret && config.get<string>('NODE_ENV') === 'production') {
          throw new Error('JWT_SECRET must be configured in production.');
        }
        return {
          secret: secret ?? 'dev-only-secret-change-before-deploy',
          signOptions: { expiresIn: '1h' },
        };
      },
    }),
  ],
  controllers: [
    AppController,
    AuthController,
    VaultController,
    WorkspaceController,
    WorkspaceInvitationController,
    AuthUserController,
    AdminController,
  ],
  providers: [
    AppService,
    AuthService,
    AuthGuard,
    VaultService,
    WorkspaceService,
    AuthUserService,
    AdminService,
    SystemAdminGuard,
    WorkspaceAdminGuard,
    { provide: APP_INTERCEPTOR, useClass: AuditLoggingInterceptor },
  ],
})
export class AppModule {}
