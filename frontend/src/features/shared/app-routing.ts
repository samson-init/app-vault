export type Screen =
  | 'landing'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'reset-password'
  | 'verify-email'
  | 'unlock'
  | 'vault-setup'
  | 'app'

export type View =
  | 'vault'
  | 'team'
  | 'shared'
  | 'settings'
  | 'audit'

export type Dialog =
  | 'project'
  | 'secret'
  | 'import'
  | 'export'
  | 'environment'
  | 'delete-environment'
  | 'invite'
  | null

export interface PendingProjectShare {
  projectId: string
  projectKey: string
}

export const PENDING_PROJECT_SHARE_STORAGE_KEY = 'devvault-pending-project-share'
export const PENDING_WORKSPACE_INVITATION_STORAGE_KEY =
  'devvault-pending-workspace-invitation'
const PENDING_PROJECT_SHARE_TTL_MS = 24 * 60 * 60 * 1000
const PENDING_WORKSPACE_INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000

export function pendingWorkspaceInvitationFromLocation(): string {
  const inviteCode = new URLSearchParams(window.location.search)
    .get('invite')
    ?.trim()
  if (inviteCode) {
    localStorage.setItem(
      PENDING_WORKSPACE_INVITATION_STORAGE_KEY,
      JSON.stringify({
        inviteCode,
        expiresAt: Date.now() + PENDING_WORKSPACE_INVITATION_TTL_MS,
      }),
    )
    return inviteCode
  }
  try {
    const stored = localStorage.getItem(
      PENDING_WORKSPACE_INVITATION_STORAGE_KEY,
    )
    if (!stored) return ''
    const parsed: unknown = JSON.parse(stored)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'inviteCode' in parsed &&
      typeof parsed.inviteCode === 'string' &&
      'expiresAt' in parsed &&
      typeof parsed.expiresAt === 'number' &&
      parsed.expiresAt > Date.now()
    ) {
      return parsed.inviteCode
    }
    localStorage.removeItem(PENDING_WORKSPACE_INVITATION_STORAGE_KEY)
  } catch {
    localStorage.removeItem(PENDING_WORKSPACE_INVITATION_STORAGE_KEY)
  }
  return ''
}

export function projectShareFromLocation(): PendingProjectShare | null {
  const fragment = new URLSearchParams(window.location.hash.slice(1))
  const projectId = fragment.get('projectId')
  const projectKey = fragment.get('projectKey')
  return projectId && projectKey ? { projectId, projectKey } : null
}

export function savePendingProjectShare(): PendingProjectShare | null {
  const current = projectShareFromLocation()
  if (current) {
    localStorage.setItem(
      PENDING_PROJECT_SHARE_STORAGE_KEY,
      JSON.stringify({
        ...current,
        expiresAt: Date.now() + PENDING_PROJECT_SHARE_TTL_MS,
      }),
    )
    return current
  }
  try {
    const stored = localStorage.getItem(PENDING_PROJECT_SHARE_STORAGE_KEY)
    if (!stored) return null
    const parsed: unknown = JSON.parse(stored)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'projectId' in parsed &&
      typeof parsed.projectId === 'string' &&
      'projectKey' in parsed &&
      typeof parsed.projectKey === 'string' &&
      'expiresAt' in parsed &&
      typeof parsed.expiresAt === 'number' &&
      parsed.expiresAt > Date.now()
    ) {
      return { projectId: parsed.projectId, projectKey: parsed.projectKey }
    }
    localStorage.removeItem(PENDING_PROJECT_SHARE_STORAGE_KEY)
  } catch {
    localStorage.removeItem(PENDING_PROJECT_SHARE_STORAGE_KEY)
  }
  return null
}

export function getScreenFromLocation(): Screen {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  if (path === '/register') return 'register'
  if (path === '/login') return 'login'
  if (path === '/forgot-password') return 'forgot-password'
  if (path === '/reset-password') return 'reset-password'
  if (path === '/verify-email') return 'verify-email'
  if (path === '/' && sessionStorage.getItem('devvault-access-token')) return 'unlock'
  if (path === '/vault-setup') {
    return sessionStorage.getItem('devvault-access-token') ? 'vault-setup' : 'login'
  }
  if (path === '/app') {
    return sessionStorage.getItem('devvault-access-token') ? 'unlock' : 'login'
  }
  return 'landing'
}
