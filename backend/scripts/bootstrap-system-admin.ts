import {
  MAX_ACTIVE_SYSTEM_ADMINISTRATORS,
  SYSTEM_ADMIN_ASSIGNMENT_LOCK_ID,
} from '../src/config/admin.constants';
import { CryptographyAdapter } from '../src/infrastructure/security/cryptography.adapter';
import dataSource from '../src/infrastructure/persistence/typeorm/data-source';
import {
  TypeOrmUser,
  TypeOrmUserRoleAssignment,
  TypeOrmUserSettings,
  TypeOrmWorkspace,
  TypeOrmWorkspaceMember,
  UserRole,
} from '../src/infrastructure/persistence/typeorm/entities';

async function bootstrapSystemAdmin(): Promise<void> {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Set BOOTSTRAP_ADMIN_EMAIL to a valid account email.');
  }
  const initialPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;

  await dataSource.initialize();
  try {
    await dataSource.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock($1::bigint)', [
        SYSTEM_ADMIN_ASSIGNMENT_LOCK_ID,
      ]);

      const users = manager.getRepository(TypeOrmUser);
      const roles = manager.getRepository(UserRole);
      const adminRole = await roles.findOneBy({
        name: 'system_admin',
        scope: 'system',
      });
      if (!adminRole) {
        throw new Error(
          'System roles are not configured; apply database migrations first.',
        );
      }

      const assignments = manager.getRepository(TypeOrmUserRoleAssignment);
      const administratorCount = await assignments
        .createQueryBuilder('assignment')
        .innerJoin('assignment.user', 'user', 'user.deletedAt IS NULL')
        .innerJoin(
          'assignment.userRole',
          'role',
          'role.name = :name AND role.scope = :scope',
          { name: 'system_admin', scope: 'system' },
        )
        .getCount();
      if (administratorCount >= MAX_ACTIVE_SYSTEM_ADMINISTRATORS) {
        throw new Error(
          `The system already has the maximum of ${MAX_ACTIVE_SYSTEM_ADMINISTRATORS} active system administrators.`,
        );
      }

      let user = await users.findOneBy({ email });
      if (user && !user.emailVerified) {
        throw new Error(
          `The existing account ${email} must be verified before admin access can be granted.`,
        );
      }
      const existingAssignment = user
        ? await assignments.findOneBy({ userId: user.id })
        : null;
      if (existingAssignment?.userRoleId === adminRole.id) {
        throw new Error(
          `The account ${email} is already a system administrator.`,
        );
      }

      if (!user) {
        if (
          !initialPassword ||
          initialPassword.length < 12 ||
          initialPassword.length > 200
        ) {
          throw new Error(
            'Set BOOTSTRAP_ADMIN_PASSWORD to a password between 12 and 200 characters to create the initial account.',
          );
        }

        const passwordHash = await new CryptographyAdapter().hashPassword(
          initialPassword,
        );
        user = await users.save(
          users.create({
            email,
            displayName: email.split('@', 1)[0] || 'System admin',
            passwordHash,
            emailVerified: true,
            emailVerificationHash: null,
            emailVerificationExpiresAt: null,
            mustChangePassword: true,
          }),
        );

        await manager.getRepository(TypeOrmUserSettings).save(
          manager.getRepository(TypeOrmUserSettings).create({
            user,
            userId: user.id,
            storageMode: null,
          }),
        );
      } else {
        const hasMembership =
          (await manager
            .getRepository(TypeOrmWorkspaceMember)
            .countBy({ userId: user.id })) > 0;
        const ownsWorkspace = await manager
          .getRepository(TypeOrmWorkspace)
          .findOneBy({ owner: { id: user.id } });
        if (hasMembership || ownsWorkspace) {
          throw new Error(
            'The existing account must not belong to or own a workspace before it can become a system administrator.',
          );
        }
      }

      await assignments.save(
        assignments.create({
          ...existingAssignment,
          userId: user.id,
          userRoleId: adminRole.id,
          userRole: adminRole,
          scope: 'system',
          assignedAt: new Date(),
          assignedByUserId: null,
        }),
      );
    });
  } finally {
    await dataSource.destroy();
  }

  console.log(`System administrator is ready: ${email}`);
}

bootstrapSystemAdmin().catch((error: unknown) => {
  console.error(
    error instanceof Error
      ? error.message
      : 'System administrator bootstrap failed.',
  );
  process.exitCode = 1;
});
