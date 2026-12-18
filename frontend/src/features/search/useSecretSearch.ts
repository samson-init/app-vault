import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react'
import type { Dialog } from '../shared/app-routing'
import { useVaultDerivedState } from '../vault/useVaultDerivedState'

type SearchResults = ReturnType<typeof useVaultDerivedState>['allSecrets']
type SearchResult = SearchResults[number]

interface SecretSearchOptions {
  allSecrets: SearchResults
  snapshotAvailable: boolean
  setDialog: Dispatch<SetStateAction<Dialog>>
  setActiveProjectId: Dispatch<SetStateAction<string>>
  setActiveEnvironmentId: Dispatch<SetStateAction<string>>
  copyToClipboard: (value: string, label: string) => Promise<void>
}

export function useSecretSearch({
  allSecrets,
  snapshotAvailable,
  setDialog,
  setActiveProjectId,
  setActiveEnvironmentId,
  copyToClipboard,
}: SecretSearchOptions) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  const results = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return []
    return allSecrets
      .filter(({ project, environment, secret }) =>
        `${project.name} ${environment.name} ${secret.name} ${secret.username ?? ''}`
          .toLowerCase()
          .includes(normalizedQuery),
      )
      .slice(0, 8)
  }, [allSecrets, query])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === 'k' &&
        snapshotAvailable
      ) {
        event.preventDefault()
        setOpen(true)
        setQuery('')
      }
      if (event.key === 'Escape') {
        setOpen(false)
        setDialog(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [setDialog, snapshotAvailable])

  const selectResult = async (result: SearchResult) => {
    setActiveProjectId(result.project.id)
    setActiveEnvironmentId(result.environment.id)
    setOpen(false)
    setQuery('')
    if (
      result.environment.id === 'production' &&
      !window.confirm('Copy a PRODUCTION secret to your clipboard?')
    )
      return
    await copyToClipboard(result.secret.value, result.secret.name)
  }

  return {
    open,
    setOpen,
    query,
    setQuery,
    results,
    selectResult,
  }
}
