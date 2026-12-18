export type WorkspaceRole =
  | 'owner'
  | 'admin'
  | 'member'
  | 'developer'
  | 'product_owner'
  | 'product_manager';

export type UserRoleScope = 'system' | 'workspace';