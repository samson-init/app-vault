import type { StorageMode, VaultEnvelope } from '../vault/vault';

export type { StorageMode } from '../vault/vault';

export interface AccountProfile {
  id: string;
  email: string;
  emailVerified: boolean;
  storageMode?: StorageMode;
  role: 'user' | 'system_admin';
  mustChangePassword: boolean;
  workspaceRole: WorkspaceRole | null;
  createdAt: string;
}

export interface AccountSession {
  accessToken: string;
  user: AccountProfile;
}

export interface RegistrationResult {
  email: string;
  emailVerificationRequired: boolean;
  verificationEmailSent: boolean;
}

export interface WorkspaceSummary {
  workspaceId: string;
  joinedCount: number;
  pendingInvitationsCount: number;
  totalInvitationsCount: number;
  memberCount: number;
}

export type WorkspaceRole =
  | 'owner'
  | 'admin'
  | 'member'
  | 'developer'
  | 'product_owner'
  | 'product_manager';

export interface WorkspaceMember {
  userId: string;
  displayName: string | null;
  role: WorkspaceRole;
  joinedAt: string;
}

export interface WorkspaceInvitation {
  email: string;
  projectId: string | null;
  role: WorkspaceRole;
  status: 'pending' | 'expired';
  createdAt: string;
  expiresAt: string;
}

export interface WorkspaceDetails {
  members: WorkspaceMember[];
  invitations: WorkspaceInvitation[];
}

export interface CreatedInvitation {
  id: string;
  email: string;
  role: Exclude<WorkspaceRole, 'owner'>;
  projectId: string;
  projectName: string;
  status: string;
  expiresAt: string;
  registrationUrl: string;
  invitationCode: string;
  note: string;
}

export interface ResponseResult<T> {
  code: number;
  message: string;
  isSuccess: boolean;
  data: T | null;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1'
).replace(/\/$/, '');

async function readResponseResult<T>(
  response: Response,
  fallbackMessage: string,
): Promise<T> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw response.ok
      ? new Error('The API returned an invalid response.')
      : new ApiError(fallbackMessage, response.status);
  }

  if (typeof payload !== 'object' || payload === null) {
    throw response.ok
      ? new Error('The API returned an invalid response.')
      : new ApiError(fallbackMessage, response.status);
  }
  const result = payload as ResponseResult<T>;
  if (
    typeof result.code !== 'number' ||
    typeof result.message !== 'string' ||
    typeof result.isSuccess !== 'boolean' ||
    !('data' in result)
  ) {
    throw response.ok
      ? new Error('The API returned an invalid response.')
      : new ApiError(fallbackMessage, response.status);
  }
  if (!response.ok) {
    throw new ApiError(result.message || fallbackMessage, response.status);
  }
  if (!result.isSuccess) {
    throw new Error(result.message || fallbackMessage);
  }
  if (result.data === null) {
    throw new Error('The API response did not contain data.');
  }
  return result.data;
}

export async function request<T>(
  path: string,
  token?: string,
  body?: unknown,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = body === undefined
    ? 'GET'
    : 'POST',
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error(
      'Could not reach the server. Check that you are connected to the internet.',
    );
  }

  return readResponseResult<T>(
    response,
    `Request failed with HTTP ${response.status}.`,
  );
}

export const AUTH_ENDPOINTS = {
  requestVaultPassphraseReset: '/auth/vault-passphrase-reset/request',
  confirmVaultPassphraseReset: '/auth/vault-passphrase-reset/confirm',
} as const;

export interface VaultPassphraseResetChallenge {
  challengeId: string;
  expiresAt: string;
}

export function requestVaultPassphraseReset(
  token: string,
  accountPassword: string,
): Promise<VaultPassphraseResetChallenge> {
  return request(AUTH_ENDPOINTS.requestVaultPassphraseReset, token, {
    accountPassword,
  });
}

export function confirmVaultPassphraseReset(
  token: string,
  challengeId: string,
  verificationCode: string,
): Promise<{ resetAuthorized: boolean }> {
  return request(AUTH_ENDPOINTS.confirmVaultPassphraseReset, token, {
    challengeId,
    verificationCode,
  });
}

export function registerAccount(input: {
  email?: string;
  password: string;
  inviteCode?: string;
}): Promise<RegistrationResult> {
  return request('/auth/register', undefined, input);
}

export function verifyAccountEmail(
  token: string,
): Promise<{ emailVerified: boolean }> {
  return request('/auth/verify-email', undefined, { token });
}

export function resendAccountVerification(
  email: string,
): Promise<{ accepted: true }> {
  return request('/auth/verification/resend', undefined, { email });
}

export function loginAccount(input: {
  email: string;
  password: string;
}): Promise<AccountSession> {
  return request('/auth/login', undefined, input);
}

export function getProfile(token: string): Promise<AccountProfile> {
  return request('/auth/me', token);
}

export function getCloudVault(
  token: string,
): Promise<{ envelope: VaultEnvelope | null; updatedAt: string | null }> {
  return request('/vault', token);
}

export async function saveCloudVault(
  token: string,
  envelope: VaultEnvelope,
): Promise<{ updatedAt: string }> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/vault`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ envelope }),
    });
  } catch {
    throw new Error(
      'Could not sync your encrypted vault. Your local copy is unchanged.',
    );
  }
  return readResponseResult<{ updatedAt: string }>(
    response,
    `Vault sync failed with HTTP ${response.status}.`,
  );
}

export interface CloudProjectVault {
  projectId: string;
  storageMode: 'cloud' | 'hybrid';
  envelope: VaultEnvelope;
  updatedAt: string;
  shared?: boolean;
}

export interface ProjectShareEnvelope {
  salt: string;
  iv: string;
  ciphertext: string;
}

export interface CreateWorkspaceInvitationInput {
  email: string;
  projectId: string;
  projectName: string;
  role: Exclude<WorkspaceRole, 'owner'>;
  storageMode: 'cloud' | 'hybrid';
  envelope: ProjectShareEnvelope;
}

export function getCloudProjectVaults(
  token: string,
): Promise<{
  projects: CloudProjectVault[];
  legacyEnvelope: VaultEnvelope | null;
}> {
  return request('/vault/projects', token);
}

export async function saveCloudProjectVault(
  token: string,
  projectId: string,
  storageMode: StorageMode,
  envelope: VaultEnvelope,
): Promise<{ updatedAt: string }> {
  let response: Response;
  try {
    response = await fetch(
      `${API_BASE}/vault/projects/${encodeURIComponent(projectId)}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ storageMode, envelope }),
      },
    );
  } catch {
    throw new Error(
      'Could not sync this encrypted project. Your local copy is unchanged.',
    );
  }
  return readResponseResult<{ updatedAt: string }>(
    response,
    `Project sync failed with HTTP ${response.status}.`,
  );
}

export function changeAccountPassword(
  token: string,
  currentPassword: string,
  newPassword: string,
): Promise<{ mustChangePassword: false }> {
  return fetch(`${API_BASE}/auth/password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  }).then(async (response) => {
    return readResponseResult<{ mustChangePassword: false }>(
      response,
      `Password update failed with HTTP ${response.status}.`,
    );
  });
}

export function getWorkspaceSummary(token: string): Promise<WorkspaceSummary> {
  return request('/workspace/summary', token);
}

export function getWorkspaceDetails(token: string): Promise<WorkspaceDetails> {
  return request('/workspace/members', token);
}

export function inviteWorkspaceMember(
  token: string,
  input: CreateWorkspaceInvitationInput,
): Promise<CreatedInvitation> {
  return request('/workspace/invitations', token, input);
}

export function getWorkspaceInvitation(
  invitationCode: string,
): Promise<{ email: string; expiresAt: string }> {
  return request('/workspace/invitations/lookup', undefined, {
    invitationCode,
  });
}

export function acceptWorkspaceInvitation(
  token: string,
  invitationCode: string,
): Promise<{ workspaceId: string; role: WorkspaceRole }> {
  return request('/workspace/invitations/accept', token, { invitationCode });
}

export function updateWorkspaceMemberRole(
  token: string,
  userId: string,
  role: Exclude<WorkspaceRole, 'owner'>,
  currentPassword: string,
): Promise<{ userId: string; role: Exclude<WorkspaceRole, 'owner'> }> {
  return request(
    `/workspace/members/${encodeURIComponent(userId)}/role`,
    token,
    { role, currentPassword },
    'PATCH',
  );
}

export function reportWorkspaceUsage(
  token: string,
  usage: {
    projectCount: number;
    environmentCount: number;
    secretCount: number;
  },
): Promise<{ accepted: boolean }> {
  return request('/workspace/usage', token, usage, 'PUT');
}
