# Admin frontend API contract

The admin screens use the routes below. All responses use the existing
`ResponseResult<T>` envelope. Apply the `AdminAuditAndRecovery1765700000000`,
`OrganizationMembershipAndUsage1797240000000`, and
`ProjectInvitations1797250000000` TypeORM migrations before using the endpoints.

## Organization and system administration

All routes in this section require a valid session and a server-side system-admin
role check. Do not rely on hidden frontend controls for authorization.
Provision the first system administrator through a trusted out-of-band
administrative process after applying the database migration; system-admin
routes intentionally cannot self-bootstrap.

| Method and route | Purpose |
| --- | --- |
| `GET /api/v1/admin/organizations` | List organizations for the system console. Return `{ items: [{ id, name, memberCount, createdAt, status }] }`. |
| `GET /api/v1/admin/organizations/:organizationId` | Return `{ organization, counts: { administrators, members, developers, environments, secrets }, metricsSource, metricsUpdatedAt, members }`. Member rows contain user ID, display name, role, membership status, and join date; never email. |
| `PATCH /api/v1/admin/organizations/:organizationId/members/:userId/status` | Body: `{ status: "active"\|"suspended", currentPassword }`. Re-authenticate and suspend/restore only this organization membership. The owner cannot be suspended. |
| `PATCH /api/v1/admin/organizations/:organizationId/members/:userId/role` | Body: `{ role: "admin"\|"member"\|"developer"\|"product_owner"\|"product_manager", currentPassword }`. Re-authenticate; role changes are scoped to this organization and cannot change the owner or system-admin role. |
| `DELETE /api/v1/admin/organizations/:organizationId/members/:userId` | Body: `{ currentPassword }`. Re-authenticate and remove only this organization membership; do not delete the user account or organization data. The owner cannot be removed. |
| `GET /api/v1/admin/system-administrators` | List assigned system admins. Return `{ items: [{ userId, username, assignedAt, status }] }`. Do not include email addresses. |
| `GET /api/v1/admin/organizations/:organizationId/audit-logs` | Read one organization's logs. Query: `category=login\|activity`, `from`, `to`, `page`, `pageSize`. Return `{ items, page, pageSize, total }`. |
| `GET /api/v1/admin/log-retention` | Read global retention policy: `{ enabled, retentionDays, updatedAt }`. |
| `PUT /api/v1/admin/log-retention` | Save `{ enabled, retentionDays }`; validate retention bounds and record who changed it. |
| `POST /api/v1/admin/system-administrators` | Body: `{ email, currentPassword }`. Re-authenticate the actor and reject assignment beyond the two-account maximum. |
| `DELETE /api/v1/admin/system-administrators/:userId` | Body: `{ currentPassword }`. Re-authenticate the actor and prevent removing the final active system admin. |

Audit log entries should include `id`, `username`, `role`, `ipAddress`,
`action`, `occurredAt`, and `device`. Do not include a user's email. Login
records and user-activity records must be separate categories. System-admin
audit access should be read-only and itself audited.

## Workspace administration and team roster

Workspace routes must scope queries to the authenticated user's workspace. Only
workspace owners/admins can read audit logs or change retention. Every joined
workspace member can read the roster.

| Method and route | Purpose |
| --- | --- |
| `GET /api/v1/workspace/members` | Return `{ members: [{ userId, displayName, role, joinedAt }], invitations }`. Allow any joined member to read the roster; never include member email in `members`. |
| `PATCH /api/v1/workspace/members/:userId/role` | Body: `{ role: "admin"\|"member"\|"developer"\|"product_owner"\|"product_manager", currentPassword }`. Require workspace owner/admin, re-authenticate, and protect the owner and system-admin role. |
| `POST /api/v1/workspace/invitations` | Require workspace owner/admin. Body: `{ email, projectId, projectName, role, storageMode, envelope }`. Assign the selected organization role and project access atomically; the envelope must contain ciphertext only. |
| `GET /api/v1/workspace/audit-logs` | Read this workspace's logs. Query and result envelope match the organization audit route. Require workspace owner/admin. |
| `GET /api/v1/workspace/log-retention` | Read this workspace's `{ enabled, retentionDays, updatedAt }` policy. Require workspace owner/admin. |
| `PUT /api/v1/workspace/log-retention` | Save `{ enabled, retentionDays }` for this workspace. Require workspace owner/admin. |
| `PUT /api/v1/workspace/usage` | Authenticated active members submit `{ projectCount, environmentCount, secretCount }`; derive user/workspace IDs from the session, validate non-negative bounded integers, and upsert one report per member. |
| `POST /api/v1/workspace/invitations/lookup` | Public, non-cacheable bearer-token lookup with body `{ invitationCode }` for a pending, unexpired invite. Return only `{ email, expiresAt }`; otherwise return a generic invalid/expired response. |
| `GET /api/v1/vault/projects` | Return the caller's private cloud envelopes plus envelopes for projects the caller is explicitly granted access to. Shared entries are marked `shared`; never return them to other workspace members by default. |
| `PUT /api/v1/vault/projects/:projectId` | Allow updates to an existing private project only to workspace admins/owners; shared-project writes require an active project grant and active workspace membership. |

Project sharing uses a separate random project key. The frontend places it in
the invitation URL fragment, which browsers do not send in HTTP requests; the
backend stores and serves only encrypted project envelopes. The full invitation
URL is a bearer credential: anyone who receives it can open the project, and
membership removal cannot erase plaintext or keys already downloaded by a
member. Keep that limitation visible in the invite UI.

`GET /workspace/members` resolves the current membership and returns roster
entries without member email addresses. Only owners/admins receive pending
invitation data, separate from the member roster.

For invitation registration, submit `POST /api/v1/auth/register` with
`{ password, inviteCode }` and omit `email`. The backend derives the account
email from the locked invitation row in the same transaction that consumes the
invite, so a client cannot substitute another email. The lookup endpoint is
unauthenticated because the high-entropy invitation code is its bearer
credential; do not share the link publicly.

Organization environment/secret counts are client-reported metadata calculated
from decrypted local vault snapshots. They are aggregated from active members'
reports and are not independently verifiable by the server because vault data is
encrypted client-side. A failed usage report must not fail or roll back a local
vault save. Do not treat these values as authoritative billing or compliance
data.

## Forgotten vault passphrase

The account password and vault passphrase are separate. The vault is encrypted
client-side; neither an admin nor a reset code can recover a forgotten
passphrase or decrypt existing vault data. Offer a **destructive reset**, not a
passphrase-reveal operation:

| Method and route | Purpose |
| --- | --- |
| `POST /api/v1/auth/vault-passphrase-reset/request` | Require the account password, then issue a short-lived verification challenge. Return only `{ challengeId, expiresAt }`. |
| `POST /api/v1/auth/vault-passphrase-reset/confirm` | Accept `{ challengeId, verificationCode }`, consume it once, invalidate server-held encrypted vault envelopes, and return `{ resetAuthorized: true }`. The client must explain that inaccessible local files and all old vault contents cannot be restored before it initializes a new vault. |

Until email delivery is available, the backend may write the one-time code to
its development log **only when running in a non-production environment**. Never
return the code in the API response, persist it in plaintext, or log it in
production. Rate-limit requests and verification attempts, expire challenges,
and invalidate prior challenges on a new request.

## Security requirements

- Enforce authentication, role checks, workspace scoping, pagination limits,
  date-range validation, and retention bounds on the server for every request.
- Use a separate system-admin guard and workspace-role guard; the existing
  authenticated-user guard alone is insufficient for these routes.
- Enforce the maximum of two active system admins atomically for supported
  application role mutations, including concurrent assignments. Preserve at
  least one active system admin.
- Role mutations require the actor's current account password. Vault reset
  requires the account password and a short-lived one-time code.
- Keep audit events append-only to normal admin users, avoid logging secrets,
  passwords, authenticator seeds, or verification codes in production, and
  audit access to audit logs and retention changes.
- Authenticator-app MFA and legal holds are not implemented in this repository.
  The current API therefore does not meet an MFA-required production posture;
  implement and enforce MFA before exposing privileged operations in production.
  Retention currently deletes records according to the configured scope and
  duration, so legal-hold requirements need a separate policy before use.
