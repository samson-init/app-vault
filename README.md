# Dev Vault API

The backend is a NestJS API backed by PostgreSQL.

## Architecture and persistence boundaries

- `src/domain/` contains framework-independent business types and rules. Domain
  files must not import NestJS, TypeORM, or PostgreSQL-specific code.
- `src/application/ports/` defines one repository contract per responsibility.
  `repositories.ts` is only a compatibility barrel; application code should
  import the specific port it needs.
- TypeORM models live in `src/infrastructure/persistence/typeorm/entities.ts`
  and `src/infrastructure/persistence/typeorm/entities/`. They describe
  database tables and relations, not domain entities.
- TypeORM adapters live under
  `src/infrastructure/persistence/typeorm/repositories/` and implement the
  application ports. The persistence module wires each port token to its
  adapter.
- `TypeOrmAccountRegistrationRepository` keeps account creation, workspace
  membership, and invitation acceptance in one database transaction. Keep that
  transaction intact when changing registration responsibilities.

## Setup and run

From `backend/`:

```bash
pnpm install
Copy-Item .env.example .env
```

Set `DATABASE_URL` to the clean development database in `.env`. For production,
set `JWT_SECRET` to a long, unique secret. Apply the schema migration described
below before starting the development server:

```bash
pnpm run start:dev
```

## Database migration and first administrator

The local development schema uses one initial migration. It is intended for a
new, empty database; this migration history replaces the previous local
migration sequence. Do not apply it to an existing or shared database. After
creating the clean development database, run:

```bash
pnpm run migrate:dev
```

The initial schema keeps account storage preferences in `user_settings`,
defines scoped system and workspace roles in `user_roles`, and references role
IDs from assignments, workspace memberships, and invitations. It seeds the
standard role definitions, including `system_admin`, but does not assign that
role to an account. The application does not run migrations automatically.

Provision a system administrator from `backend/` with the bootstrap command.
It can be run again to provision another administrator until the two-account
limit is reached. For each new account, set a unique initial password of
12–200 characters:

```powershell
$env:BOOTSTRAP_ADMIN_EMAIL = 'admin@example.com'
$env:BOOTSTRAP_ADMIN_PASSWORD = '<choose-a-unique-initial-password>'
pnpm run bootstrap:admin
```

The command requires database access and refuses to run if the account is
already a system administrator or the two-account limit has been reached. If
the email is not registered, it creates a verified account and assigns the
system administrator role without creating a workspace. It forces a password
change at first sign-in. If the email already belongs to a verified account, it
preserves that account's password and only grants the administrator role; that
account must not own or belong to a workspace. The initial password is not
stored in the database in plaintext or sent by email.

System administrators go directly to the admin console and do not have
workspace access or need a vault passphrase. When administrator access is
revoked, the account receives a personal workspace again. Regular users set a
separate vault passphrase because their vault is encrypted client-side. The
bootstrap is a local CLI command, not a public endpoint.

## Email delivery with Gmail SMTP

Enable 2-Step Verification on the Gmail account used for sending, then create
an app password in that Google account. Set `GMAIL_USER` and
`GMAIL_APP_PASSWORD` in `.env`; the app password is used instead of the regular
account password. Gmail SMTP uses `smtp.gmail.com` on port 587 with STARTTLS.
`GMAIL_SENDER_NAME` is optional and defaults to `Dev Vault`. Verification and
invitation emails are sent to their actual recipients; there is no sandbox
recipient redirect.

A system administrator can verify the setup with
`POST /api/v1/admin/email/test` using a bearer token and JSON body
`{"recipient":"you@example.com"}`.

Standard accounts, including users registering from an invitation, must verify
their email before sign-in. Registration sends a single-use link that expires
after 24 hours. If delivery fails, the account remains available for recovery
through the frontend's **Resend verification link** action. System administrators
are exempt. After verifying, sign in to receive an access token; the separate
vault passphrase is confirmed locally when saving projects, environments,
secrets, test accounts, or imported environment variables.

Test Account:
vault-system@yopmail.com
Password12345
By default the API is served at `http://localhost:3000`.

## API documentation

- Scalar interactive reference: <http://localhost:3000/reference>
- OpenAPI JSON (import this into API clients): <http://localhost:3000/openapi.json>
- Swagger UI: <http://localhost:3000/docs>

The API routes use the `/api/v1` prefix. Protected endpoints require a JWT in
the `Authorization: Bearer <accessToken>` header.

## Postman

1. Start the API and choose **Import > Link**.
2. Import `http://localhost:3000/openapi.json` to generate a collection.
3. Create an environment with `baseUrl` set to `http://localhost:3000` and
   `token` initially empty. Use `{{baseUrl}}` for the server URL.
4. Send `POST {{baseUrl}}/api/v1/auth/register` with **Body > raw > JSON**:

   ```json
   {
     "email": "you@example.com",
     "password": "a-long-password-at-least-12-characters"
   }
   ```

   Open the verification link delivered to the account's email, then send
   `POST {{baseUrl}}/api/v1/auth/login` with the same email and password.
   Save the returned `accessToken` in the environment's `token` variable:

   ```javascript
   pm.environment.set('token', pm.response.json().data.accessToken);
   ```

4. For protected requests, select **Authorization > Bearer Token** and enter
   `{{token}}`. Unverified standard accounts cannot sign in or use protected
   endpoints.

## Bruno

1. Create a Bruno collection and use **Import Collection > OpenAPI** to import
   `http://localhost:3000/openapi.json`.
2. Create a collection environment with `baseUrl` set to
   `http://localhost:3000` and `token` empty. Use `{{baseUrl}}` in request URLs.
3. Send `POST {{baseUrl}}/api/v1/auth/register` with a JSON body:

   ```json
   {
     "email": "you@example.com",
     "password": "a-long-password-at-least-12-characters"
   }
   ```

   Open the verification link delivered to the account's email, then send
   `POST {{baseUrl}}/api/v1/auth/login` with the same credentials. Copy the
   returned `data.accessToken` into the environment's `token` variable. For
   protected requests, choose **Bearer Token** authentication and set the token
   to `{{token}}`.
