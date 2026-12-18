export const ADMIN_ENDPOINTS = {
  organizations: '/admin/organizations',
  organizationDetails: (organizationId: string) =>
    `/admin/organizations/${encodeURIComponent(organizationId)}`,
  organizationMemberStatus: (organizationId: string, userId: string) =>
    `/admin/organizations/${encodeURIComponent(organizationId)}/members/${encodeURIComponent(userId)}/status`,
  organizationMemberRole: (organizationId: string, userId: string) =>
    `/admin/organizations/${encodeURIComponent(organizationId)}/members/${encodeURIComponent(userId)}/role`,
  removeOrganizationMember: (organizationId: string, userId: string) =>
    `/admin/organizations/${encodeURIComponent(organizationId)}/members/${encodeURIComponent(userId)}`,
  systemAdministrators: '/admin/system-administrators',
  revokeSystemAdministrator: (userId: string) =>
    `/admin/system-administrators/${encodeURIComponent(userId)}`,
  organizationAuditLogs: (organizationId: string) =>
    `/admin/organizations/${encodeURIComponent(organizationId)}/audit-logs`,
  workspaceAuditLogs: '/workspace/audit-logs',
  systemLogRetention: '/admin/log-retention',
  workspaceLogRetention: '/workspace/log-retention',
} as const

export const ADMIN_NAV_ITEMS = [
  { id: 'organizations', label: 'Manage Vault' },
  { id: 'access', label: 'System access' },
] as const

export const WORKSPACE_ADMIN_NAV_ITEMS = [
  { id: 'audit', label: 'Audit logs' },
] as const

export const AUDIT_CATEGORIES = [
  { id: 'login', label: 'Login logs' },
  { id: 'activity', label: 'User activity' },
] as const

export const LOG_RETENTION_OPTIONS = [
  { days: 21, label: '3 weeks' },
  { days: 30, label: '1 month' },
  { days: 60, label: '2 months' },
  { days: 90, label: '3 months' },
] as const

export const MAX_SYSTEM_ADMINISTRATORS = 2
export const ADMIN_AUDIT_PAGE_SIZE = 25
export const MAX_CUSTOM_RETENTION_DAYS = 3650
