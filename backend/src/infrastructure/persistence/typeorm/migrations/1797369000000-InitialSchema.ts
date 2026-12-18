import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1797369000000 implements MigrationInterface {
  name = 'InitialSchema1797369000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "email" varchar(320) NOT NULL,
        "display_name" varchar(128),
        "password_hash" varchar NOT NULL,
        "email_verified" boolean NOT NULL DEFAULT false,
        "email_verification_hash" varchar,
        "email_verification_expires_at" timestamptz,
        "must_change_password" boolean NOT NULL DEFAULT false,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz,
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email")
      );
      CREATE INDEX "IDX_users_deleted_at" ON "users" ("deleted_at");

      CREATE TABLE "user_roles" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" varchar(100) NOT NULL,
        "description" varchar(256) NOT NULL,
        "scope" varchar(16) NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz,
        CONSTRAINT "PK_user_roles_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_user_roles_id_scope" UNIQUE ("id", "scope"),
        CONSTRAINT "CHK_user_roles_scope"
          CHECK ("scope" IN ('system', 'workspace'))
      );
      CREATE UNIQUE INDEX "UQ_user_roles_name_scope_active"
        ON "user_roles" (LOWER("name"), "scope")
        WHERE "deleted_at" IS NULL;
      CREATE INDEX "IDX_user_roles_deleted_at" ON "user_roles" ("deleted_at");

      CREATE TABLE "user_settings" (
        "user_id" uuid NOT NULL,
        "storage_mode" varchar(16),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_user_settings_user_id" PRIMARY KEY ("user_id"),
        CONSTRAINT "FK_user_settings_user"
          FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "CHK_user_settings_storage_mode"
          CHECK ("storage_mode" IS NULL OR "storage_mode" IN ('local', 'cloud', 'hybrid'))
      );

      CREATE TABLE "user_role_assignments" (
        "user_id" uuid NOT NULL,
        "user_role_id" uuid NOT NULL,
        "scope" varchar(16) NOT NULL DEFAULT 'system',
        "assigned_at" timestamptz NOT NULL,
        "assigned_by_user_id" uuid,
        CONSTRAINT "PK_user_role_assignments_user_id" PRIMARY KEY ("user_id"),
        CONSTRAINT "FK_user_role_assignments_user"
          FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_user_role_assignments_role"
          FOREIGN KEY ("user_role_id", "scope")
          REFERENCES "user_roles"("id", "scope") ON DELETE RESTRICT,
        CONSTRAINT "FK_user_role_assignments_assigned_by"
          FOREIGN KEY ("assigned_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL,
        CONSTRAINT "CHK_user_role_assignments_scope"
          CHECK ("scope" = 'system')
      );
      CREATE INDEX "IDX_user_role_assignments_role_scope"
        ON "user_role_assignments" ("user_role_id", "scope");

      INSERT INTO "user_roles" ("name", "description", "scope")
      VALUES
        ('user', 'Standard account access', 'system'),
        ('system_admin', 'System administrator access', 'system'),
        ('owner', 'Workspace owner', 'workspace'),
        ('admin', 'Workspace administrator', 'workspace'),
        ('member', 'Workspace member', 'workspace'),
        ('developer', 'Workspace developer', 'workspace'),
        ('product_owner', 'Workspace product owner', 'workspace'),
        ('product_manager', 'Workspace product manager', 'workspace');

      CREATE TABLE "vault_records" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "envelope" jsonb NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz,
        CONSTRAINT "PK_vault_records_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_vault_records_user_id" UNIQUE ("user_id"),
        CONSTRAINT "FK_vault_records_user"
          FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      );
      CREATE INDEX "IDX_vault_records_deleted_at" ON "vault_records" ("deleted_at");

      CREATE TABLE "workspaces" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" varchar(120),
        "owner_id" uuid NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz,
        CONSTRAINT "PK_workspaces_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_workspaces_owner"
          FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE
      );
      CREATE INDEX "IDX_workspaces_deleted_at" ON "workspaces" ("deleted_at");

      CREATE TABLE "workspace_projects" (
        "id" uuid NOT NULL,
        "workspace_id" uuid NOT NULL,
        "owner_id" uuid NOT NULL,
        "name" varchar(120) NOT NULL,
        "envelope" jsonb NOT NULL,
        "storage_mode" varchar(16) NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz,
        CONSTRAINT "PK_workspace_projects_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_workspace_projects_workspace"
          FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_workspace_projects_owner"
          FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "CHK_workspace_projects_storage_mode"
          CHECK ("storage_mode" IN ('cloud', 'hybrid'))
      );
      CREATE INDEX "IDX_workspace_projects_deleted_at"
        ON "workspace_projects" ("deleted_at");

      CREATE TABLE "workspace_members" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "workspace_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "joined_at" timestamptz NOT NULL DEFAULT now(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz,
        "user_role_id" uuid NOT NULL,
        "role_scope" varchar(16) NOT NULL DEFAULT 'workspace',
        "status" varchar(16) NOT NULL DEFAULT 'active',
        CONSTRAINT "PK_workspace_members_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_workspace_members_workspace_user"
          UNIQUE ("workspace_id", "user_id"),
        CONSTRAINT "FK_workspace_members_workspace"
          FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_workspace_members_user"
          FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_workspace_members_role"
          FOREIGN KEY ("user_role_id", "role_scope")
          REFERENCES "user_roles"("id", "scope") ON DELETE RESTRICT,
        CONSTRAINT "CHK_workspace_members_role_scope"
          CHECK ("role_scope" = 'workspace'),
        CONSTRAINT "CHK_workspace_members_status"
          CHECK ("status" IN ('active', 'suspended'))
      );
      CREATE INDEX "IDX_workspace_members_user_role"
        ON "workspace_members" ("user_role_id");
      CREATE INDEX "IDX_workspace_members_deleted_at"
        ON "workspace_members" ("deleted_at");

      CREATE TABLE "workspace_project_members" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "joined_at" timestamptz NOT NULL DEFAULT now(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz,
        CONSTRAINT "PK_workspace_project_members_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_workspace_project_members_project_user"
          UNIQUE ("project_id", "user_id"),
        CONSTRAINT "FK_workspace_project_members_project"
          FOREIGN KEY ("project_id") REFERENCES "workspace_projects"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_workspace_project_members_user"
          FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      );
      CREATE INDEX "IDX_workspace_project_members_user"
        ON "workspace_project_members" ("user_id");
      CREATE INDEX "IDX_workspace_project_members_deleted_at"
        ON "workspace_project_members" ("deleted_at");

      CREATE TABLE "workspace_invitations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "workspace_id" uuid NOT NULL,
        "project_id" uuid,
        "user_role_id" uuid NOT NULL,
        "role_scope" varchar(16) NOT NULL DEFAULT 'workspace',
        "invited_by" uuid NOT NULL,
        "email" varchar(320) NOT NULL,
        "token_hash" varchar NOT NULL,
        "status" varchar(16) NOT NULL DEFAULT 'pending',
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "expires_at" timestamptz NOT NULL,
        "accepted_at" timestamptz,
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz,
        CONSTRAINT "PK_workspace_invitations_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_workspace_invitations_token_hash" UNIQUE ("token_hash"),
        CONSTRAINT "FK_workspace_invitations_workspace"
          FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_workspace_invitations_project"
          FOREIGN KEY ("project_id") REFERENCES "workspace_projects"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_workspace_invitations_role"
          FOREIGN KEY ("user_role_id", "role_scope")
          REFERENCES "user_roles"("id", "scope") ON DELETE RESTRICT,
        CONSTRAINT "FK_workspace_invitations_invited_by"
          FOREIGN KEY ("invited_by") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "CHK_workspace_invitations_role_scope"
          CHECK ("role_scope" = 'workspace'),
        CONSTRAINT "CHK_workspace_invitations_status"
          CHECK ("status" IN ('pending', 'accepted', 'revoked'))
      );
      CREATE INDEX "IDX_workspace_invitations_user_role"
        ON "workspace_invitations" ("user_role_id");
      CREATE INDEX "IDX_workspace_invitations_deleted_at"
        ON "workspace_invitations" ("deleted_at");

      CREATE TABLE "workspace_usage_reports" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "workspace_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "project_count" integer NOT NULL DEFAULT 0,
        "environment_count" integer NOT NULL DEFAULT 0,
        "secret_count" integer NOT NULL DEFAULT 0,
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz,
        CONSTRAINT "PK_workspace_usage_reports_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_workspace_usage_reports_workspace_user"
          UNIQUE ("workspace_id", "user_id"),
        CONSTRAINT "FK_workspace_usage_reports_workspace"
          FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_workspace_usage_reports_user"
          FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "CHK_workspace_usage_reports_nonnegative"
          CHECK ("project_count" >= 0 AND "environment_count" >= 0 AND "secret_count" >= 0)
      );
      CREATE INDEX "IDX_workspace_usage_reports_deleted_at"
        ON "workspace_usage_reports" ("deleted_at");

      CREATE TABLE "audit_logs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "workspace_id" uuid,
        "user_id" uuid,
        "username" varchar(128) NOT NULL,
        "role" varchar(32) NOT NULL,
        "category" varchar(16) NOT NULL,
        "ip_address" varchar(64) NOT NULL,
        "action" varchar(512) NOT NULL,
        "occurred_at" timestamptz NOT NULL DEFAULT now(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz,
        "device" varchar(512) NOT NULL,
        "outcome" varchar(16) NOT NULL,
        CONSTRAINT "PK_audit_logs_id" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_audit_logs_category"
          CHECK ("category" IN ('login', 'activity')),
        CONSTRAINT "CHK_audit_logs_outcome"
          CHECK ("outcome" IN ('success', 'failure'))
      );
      CREATE INDEX "IDX_audit_logs_workspace_category_date"
        ON "audit_logs" ("workspace_id", "category", "occurred_at" DESC);
      CREATE INDEX "IDX_audit_logs_date" ON "audit_logs" ("occurred_at");
      CREATE INDEX "IDX_audit_logs_deleted_at" ON "audit_logs" ("deleted_at");

      CREATE TABLE "log_retention_policies" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "scope_key" varchar(64) NOT NULL,
        "workspace_id" uuid,
        "enabled" boolean NOT NULL DEFAULT false,
        "retention_days" integer NOT NULL DEFAULT 90,
        "updated_by" uuid,
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz,
        CONSTRAINT "PK_log_retention_policies_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_log_retention_policies_scope_key" UNIQUE ("scope_key"),
        CONSTRAINT "CHK_log_retention_policies_days"
          CHECK ("retention_days" BETWEEN 1 AND 3650)
      );
      CREATE INDEX "IDX_log_retention_policies_deleted_at"
        ON "log_retention_policies" ("deleted_at");

      CREATE TABLE "vault_passphrase_reset_challenges" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "token_hash" varchar(64) NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "expires_at" timestamptz NOT NULL,
        "attempt_count" integer NOT NULL DEFAULT 0,
        "consumed_at" timestamptz,
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz,
        CONSTRAINT "PK_vault_passphrase_reset_challenges_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_vault_passphrase_reset_challenges_user"
          FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "CHK_vault_passphrase_reset_attempts"
          CHECK ("attempt_count" BETWEEN 0 AND 5)
      );
      CREATE INDEX "IDX_vault_passphrase_reset_user_created"
        ON "vault_passphrase_reset_challenges" ("user_id", "created_at" DESC);
      CREATE INDEX "IDX_vault_passphrase_reset_challenges_deleted_at"
        ON "vault_passphrase_reset_challenges" ("deleted_at");
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE "vault_passphrase_reset_challenges";
      DROP TABLE "log_retention_policies";
      DROP TABLE "audit_logs";
      DROP TABLE "workspace_usage_reports";
      DROP TABLE "workspace_invitations";
      DROP TABLE "workspace_project_members";
      DROP TABLE "workspace_members";
      DROP TABLE "workspace_projects";
      DROP TABLE "workspaces";
      DROP TABLE "vault_records";
      DROP TABLE "user_role_assignments";
      DROP TABLE "user_settings";
      DROP TABLE "user_roles";
      DROP TABLE "users";
    `);
  }
}
