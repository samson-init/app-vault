import { useMemo } from 'react'
import type { AccountProfile } from '../shared/api'
import type { VaultSnapshot } from './vault'

export function useVaultDerivedState(
  snapshot: VaultSnapshot | null,
  profile: AccountProfile | null,
  activeProjectId: string,
  activeEnvironmentId: string,
  deleteEnvironmentId: string | null,
) {
  const activeProject =
    snapshot?.projects.find((project) => project.id === activeProjectId) ?? null
  const activeEnvironment =
    activeProject?.environments.find(
      (environment) => environment.id === activeEnvironmentId,
    ) ?? null
  const environmentToDelete =
    activeProject?.environments.find(
      (environment) => environment.id === deleteEnvironmentId,
    ) ?? null
  const activeSecrets = activeEnvironment?.secrets ?? []
  const allSecrets = useMemo(
    () =>
      snapshot?.projects.flatMap((project) =>
        project.environments.flatMap((environment) =>
          environment.secrets.map((secret) => ({ project, environment, secret })),
        ),
      ) ?? [],
    [snapshot],
  )
  const developmentEnvironment = activeProject?.environments.find(
    (environment) => environment.id === 'development',
  )
  const developmentKeys = new Set(
    developmentEnvironment?.secrets
      .filter((secret) => secret.kind === 'variable')
      .map((secret) => secret.name) ?? [],
  )
  const missingByEnvironment =
    activeProject?.environments
      .filter((environment) => environment.id !== 'development')
      .map((environment) => {
        const keys = new Set(
          environment.secrets
            .filter((secret) => secret.kind === 'variable')
            .map((secret) => secret.name),
        )
        return {
          environment,
          missing: [...developmentKeys].filter((key) => !keys.has(key)),
        }
      })
      .filter((item) => item.missing.length > 0) ?? []

  const canCreateProjects =
    !profile ||
    profile.role === 'system_admin' ||
    profile.workspaceRole === 'owner' ||
    profile.workspaceRole === 'admin'
  const canDeleteEnvironment =
    profile?.workspaceRole === 'owner' || profile?.workspaceRole === 'admin'
  const projectCount = snapshot?.projects.length ?? 0
  const sharedProjects =
    snapshot?.projects.filter((project) => project.sharedProject) ?? []
  const environmentCount =
    snapshot?.projects.reduce(
      (sum, project) => sum + project.environments.length,
      0,
    ) ?? 0

  return {
    activeProject,
    activeEnvironment,
    environmentToDelete,
    activeSecrets,
    allSecrets,
    missingByEnvironment,
    canCreateProjects,
    canDeleteEnvironment,
    projectCount,
    sharedProjects,
    environmentCount,
    secretCount: allSecrets.length,
  }
}
