import { request } from '../shared/api'
import { ADMIN_AUDIT_PAGE_SIZE, ADMIN_ENDPOINTS } from './admin.constants'
import type {
  AdminOrganization,
  AdminOrganizationDetails,
  AuditCategory,
  AuditLogPage,
  LogRetentionPolicy,
  SystemAdministrator,
} from './admin.types'

export function getOrganizations(token: string): Promise<{ items: AdminOrganization[] }> {
  return request(ADMIN_ENDPOINTS.organizations, token)
}

export function getOrganizationDetails(
  token: string,
  organizationId: string,
): Promise<AdminOrganizationDetails> {
  return request(ADMIN_ENDPOINTS.organizationDetails(organizationId), token)
}

export function setOrganizationMemberStatus(
  token: string,
  organizationId: string,
  userId: string,
  status: 'active' | 'suspended',
  currentPassword: string,
): Promise<{ userId: string; status: 'active' | 'suspended' }> {
  return request(
    ADMIN_ENDPOINTS.organizationMemberStatus(organizationId, userId),
    token,
    { status, currentPassword },
    'PATCH',
  )
}

export function updateOrganizationMemberRole(
  token: string,
  organizationId: string,
  userId: string,
  role: 'admin' | 'member' | 'developer' | 'product_owner' | 'product_manager',
  currentPassword: string,
): Promise<{ userId: string; role: 'admin' | 'member' | 'developer' | 'product_owner' | 'product_manager' }> {
  return request(
    ADMIN_ENDPOINTS.organizationMemberRole(organizationId, userId),
    token,
    { role, currentPassword },
    'PATCH',
  )
}

export function removeOrganizationMember(
  token: string,
  organizationId: string,
  userId: string,
  currentPassword: string,
): Promise<{ userId: string; removed: boolean }> {
  return request(
    ADMIN_ENDPOINTS.removeOrganizationMember(organizationId, userId),
    token,
    { currentPassword },
    'DELETE',
  )
}

export function getSystemAdministrators(token: string): Promise<{ items: SystemAdministrator[] }> {
  return request(ADMIN_ENDPOINTS.systemAdministrators, token)
}

export function assignSystemAdministrator(
  token: string,
  email: string,
  currentPassword: string,
): Promise<{ assigned: boolean }> {
  return request(ADMIN_ENDPOINTS.systemAdministrators, token, {
    email,
    currentPassword,
  })
}

export function revokeSystemAdministrator(
  token: string,
  userId: string,
  currentPassword: string,
): Promise<{ revoked: boolean }> {
  return request(
    ADMIN_ENDPOINTS.revokeSystemAdministrator(userId),
    token,
    { currentPassword },
    'DELETE',
  )
}

export function getAuditLogs(
  token: string,
  scope: 'system' | 'workspace',
  category: AuditCategory,
  filters: { organizationId?: string; from?: string; to?: string; page: number },
): Promise<AuditLogPage> {
  const query = new URLSearchParams({
    category,
    page: String(filters.page),
    pageSize: String(ADMIN_AUDIT_PAGE_SIZE),
  })
  if (filters.from) query.set('from', filters.from)
  if (filters.to) query.set('to', filters.to)
  const basePath = scope === 'workspace'
    ? ADMIN_ENDPOINTS.workspaceAuditLogs
    : ADMIN_ENDPOINTS.organizationAuditLogs(filters.organizationId ?? '')
  return request(`${basePath}?${query.toString()}`, token)
}

export function getLogRetentionPolicy(
  token: string,
  scope: 'system' | 'workspace',
): Promise<LogRetentionPolicy> {
  const path = scope === 'system'
    ? ADMIN_ENDPOINTS.systemLogRetention
    : ADMIN_ENDPOINTS.workspaceLogRetention
  return request(path, token)
}

export function saveLogRetentionPolicy(
  token: string,
  scope: 'system' | 'workspace',
  policy: Pick<LogRetentionPolicy, 'enabled' | 'retentionDays'>,
): Promise<LogRetentionPolicy> {
  const path = scope === 'system'
    ? ADMIN_ENDPOINTS.systemLogRetention
    : ADMIN_ENDPOINTS.workspaceLogRetention
  return request(path, token, policy, 'PUT')
}
