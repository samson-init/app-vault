import { useCallback, useEffect, useState } from 'react'
import {
  getWorkspaceDetails,
  reportWorkspaceUsage,
  type WorkspaceDetails,
  type WorkspaceRole,
} from '../shared/api'
import type { VaultSnapshot } from '../vault/vault'

export function useWorkspace(
  accessToken: string | null,
  workspaceRole: WorkspaceRole | null,
  snapshot: VaultSnapshot | null,
) {
  const [details, setDetails] = useState<WorkspaceDetails | null>(null)
  const [error, setError] = useState('')

  const refresh = useCallback(async (token: string, role?: WorkspaceRole | null) => {
    if (!role) {
      setDetails(null)
      return
    }
    try {
      setDetails(await getWorkspaceDetails(token))
      setError('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load workspace details.')
    }
  }, [])

  useEffect(() => {
    if (!accessToken || !workspaceRole) return
    let cancelled = false
    void getWorkspaceDetails(accessToken)
      .then((nextDetails) => {
        if (!cancelled) {
          setDetails(nextDetails)
          setError('')
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : 'Could not load workspace details.')
        }
      })
    return () => {
      cancelled = true
    }
  }, [accessToken, workspaceRole])

  useEffect(() => {
    if (!snapshot || !workspaceRole || !accessToken) return
    const usage = snapshot.projects.reduce(
      (totals, project) => {
        totals.projectCount += 1
        totals.environmentCount += project.environments.length
        totals.secretCount += project.environments.reduce(
          (count, environment) => count + environment.secrets.length,
          0,
        )
        return totals
      },
      { projectCount: 0, environmentCount: 0, secretCount: 0 },
    )
    const timer = window.setTimeout(() => {
      void reportWorkspaceUsage(accessToken, usage).catch((cause) => {
        console.error('Could not report workspace usage metadata.', cause)
      })
    }, 750)
    return () => window.clearTimeout(timer)
  }, [accessToken, workspaceRole, snapshot])

  return { details, error, setError, refresh }
}
