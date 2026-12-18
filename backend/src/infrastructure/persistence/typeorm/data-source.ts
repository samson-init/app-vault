import { DataSource } from 'typeorm';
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

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL must be configured before running migrations.');
}

export default new DataSource({
  type: 'postgres',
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
    process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: true } : false,
});
