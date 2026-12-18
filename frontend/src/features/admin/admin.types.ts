export type AdminSection =
  | 'organizations'
  | 'audit'
  | 'retention'
  | 'access'
  | 'settings'
export type AuditCategory = 'login' | 'activity'

export interface AdminOrganization {
  id: string
  name: string
  memberCount: number
  createdAt: string
  status: 'active' | 'suspended'
}

export interface AdminOrganizationDetails {
  organization: AdminOrganization
  counts: {
    administrators: number
    members: number
    developers: number
    environments: number
    secrets: number
  }
  metricsSource: 'client-reported'
  metricsUpdatedAt: string | null
  members: Array<{
    userId: string
    displayName: string | null
    role: 'owner' | 'admin' | 'member' | 'developer' | 'product_owner' | 'product_manager'
    status: 'active' | 'suspended'
    joinedAt: string
  }>
}

export interface SystemAdministrator {
  userId: string
  username: string
  assignedAt: string
  status: 'active' | 'invited'
}

export interface AuditLogEntry {
  id: string
  username: string
  role: string
  ipAddress: string
  action: string
  occurredAt: string
  device: string
  organizationName?: string
}

export interface AuditLogPage {
  items: AuditLogEntry[]
  page: number
  pageSize: number
  total: number
}

export interface LogRetentionPolicy {
  enabled: boolean
  retentionDays: number
  updatedAt: string
}
