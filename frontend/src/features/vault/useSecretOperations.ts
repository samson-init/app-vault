import type {
  Dispatch,
  FormEvent,
  MutableRefObject,
  SetStateAction,
} from 'react'
import type { Dialog } from '../shared/app-routing'
import type {
  VaultEnvironment,
  VaultProject,
  VaultSecret,
  VaultSnapshot,
} from './vault'
import { makeExport, newId, parseEnv, type ExportFormat } from './vault.utils'
import type { SecretKind } from './vault'

interface SecretOperationsInput {
  snapshot: VaultSnapshot | null
  activeProject: VaultProject | null
  activeEnvironment: VaultEnvironment | null
  activeSecrets: VaultSecret[]
  secretKind: SecretKind
  secretName: string
  secretValue: string
  generatedSecret: boolean
  saveGeneratedSecret: boolean
  secretUsername: string
  secretUrl: string
  secretNotes: string
  secretExpiry: string
  editingSecretId: string | null
  importText: string
  exportFormat: ExportFormat
  clipboardTimer: MutableRefObject<number | undefined>
  confirmVaultPassphrase: (purpose: string) => Promise<boolean>
  commit: (next: VaultSnapshot) => Promise<void>
  notify: (message: string) => void
  setDialog: Dispatch<SetStateAction<Dialog>>
  setError: Dispatch<SetStateAction<string>>
  setSecretKind: Dispatch<SetStateAction<SecretKind>>
  setSecretName: Dispatch<SetStateAction<string>>
  setSecretValue: Dispatch<SetStateAction<string>>
  setShowSecretValue: Dispatch<SetStateAction<boolean>>
  setGeneratedSecret: Dispatch<SetStateAction<boolean>>
  setSaveGeneratedSecret: Dispatch<SetStateAction<boolean>>
  setSecretUsername: Dispatch<SetStateAction<string>>
  setSecretUrl: Dispatch<SetStateAction<string>>
  setSecretNotes: Dispatch<SetStateAction<string>>
  setSecretExpiry: Dispatch<SetStateAction<string>>
  setEditingSecretId: Dispatch<SetStateAction<string | null>>
  setImportText: Dispatch<SetStateAction<string>>
}

const CLIPBOARD_CLEAR_MS = 45 * 1000

export function useSecretOperations(input: SecretOperationsInput) {
  const resetSecretForm = () => {
    input.setEditingSecretId(null)
    input.setSecretKind('variable')
    input.setSecretName('')
    input.setSecretValue('')
    input.setShowSecretValue(false)
    input.setGeneratedSecret(false)
    input.setSaveGeneratedSecret(false)
    input.setSecretUsername('')
    input.setSecretUrl('')
    input.setSecretNotes('')
    input.setSecretExpiry('')
  }

  const openSecretDialog = (secret?: VaultSecret) => {
    input.setEditingSecretId(secret?.id ?? null)
    input.setSecretKind(secret?.kind ?? 'variable')
    input.setSecretName(secret?.name ?? '')
    input.setSecretValue(secret?.value ?? '')
    input.setShowSecretValue(false)
    input.setGeneratedSecret(false)
    input.setSaveGeneratedSecret(false)
    input.setSecretUsername(secret?.username ?? '')
    input.setSecretUrl(secret?.loginUrl ?? '')
    input.setSecretNotes(secret?.notes ?? '')
    input.setSecretExpiry(secret?.expiresAt ?? '')
    input.setError('')
    input.setDialog('secret')
  }

  const handleAddSecret = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const { snapshot, activeProject, activeEnvironment } = input
    if (
      !snapshot ||
      !activeProject ||
      !activeEnvironment ||
      !input.secretName.trim() ||
      !input.secretValue
    ) return
    if (input.generatedSecret && !input.saveGeneratedSecret) {
      input.setError('Choose “Save generated value to DevVault” before saving this secret.')
      return
    }
    const duplicate = input.activeSecrets.find(
      (item) =>
        item.name.toLowerCase() === input.secretName.trim().toLowerCase() &&
        item.id !== input.editingSecretId,
    )
    if (duplicate) {
      input.setError('A secret with this name already exists in the selected environment.')
      return
    }
    const secret: VaultSecret = {
      id: input.editingSecretId ?? newId(),
      name: input.secretName.trim(),
      kind: input.secretKind,
      value: input.secretValue,
      ...(input.secretKind === 'account'
        ? {
            username: input.secretUsername,
            loginUrl: input.secretUrl,
            notes: input.secretNotes,
          }
        : {}),
      ...(input.secretExpiry ? { expiresAt: input.secretExpiry } : {}),
      createdAt:
        input.activeSecrets.find((item) => item.id === input.editingSecretId)?.createdAt ??
        new Date().toISOString(),
    }
    const next = {
      ...snapshot,
      projects: snapshot.projects.map((project) =>
        project.id !== activeProject.id
          ? project
          : {
              ...project,
              environments: project.environments.map((environment) =>
                environment.id === activeEnvironment.id
                  ? {
                      ...environment,
                      secrets: input.editingSecretId
                        ? environment.secrets.map((item) =>
                            item.id === input.editingSecretId ? secret : item,
                          )
                        : [...environment.secrets, secret],
                    }
                  : environment,
              ),
            },
      ),
    }
    try {
      if (!(await input.confirmVaultPassphrase('save this secret'))) return
      const wasEditing = Boolean(input.editingSecretId)
      await input.commit(next)
      resetSecretForm()
      input.setDialog(null)
      input.notify(
        wasEditing
          ? 'Secret updated and encrypted on this device.'
          : 'Secret encrypted and saved to this device.',
      )
    } catch (cause) {
      input.setError(cause instanceof Error ? cause.message : 'Could not save this secret.')
    }
  }

  const handleImport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const { snapshot, activeProject, activeEnvironment } = input
    if (!snapshot || !activeProject || !activeEnvironment) return
    const imported = parseEnv(input.importText)
    if (imported.length === 0) {
      input.setError('No valid KEY=VALUE entries found. Check the pasted .env content.')
      return
    }
    const existing = new Set(
      activeEnvironment.secrets
        .filter((secret) => secret.kind === 'variable')
        .map((secret) => secret.name),
    )
    const additions: VaultSecret[] = imported
      .filter(({ name }) => !existing.has(name))
      .map(({ name, value }) => ({
        id: newId(),
        name,
        value,
        kind: 'variable',
        createdAt: new Date().toISOString(),
      }))
    if (additions.length === 0) {
      input.setImportText('')
      input.setDialog(null)
      input.notify('No new variables were imported; existing keys were left unchanged.')
      return
    }
    const next = {
      ...snapshot,
      projects: snapshot.projects.map((project) =>
        project.id !== activeProject.id
          ? project
          : {
              ...project,
              environments: project.environments.map((environment) =>
                environment.id === activeEnvironment.id
                  ? { ...environment, secrets: [...environment.secrets, ...additions] }
                  : environment,
              ),
            },
      ),
    }
    try {
      if (
        !(await input.confirmVaultPassphrase('import these environment variables'))
      ) {
        return
      }
      await input.commit(next)
      input.setImportText('')
      input.setDialog(null)
      input.notify(
        `Imported ${additions.length} new ${additions.length === 1 ? 'variable' : 'variables'}; existing keys were left unchanged.`,
      )
    } catch (cause) {
      input.setError(
        cause instanceof Error ? cause.message : 'Could not import environment variables.',
      )
    }
  }

  const removeSecret = async (secretId: string) => {
    const { snapshot, activeProject, activeEnvironment } = input
    if (!snapshot || !activeProject || !activeEnvironment) return
    if (
      !window.confirm('Delete this secret from the local vault? This cannot be undone.')
    ) return
    const next = {
      ...snapshot,
      projects: snapshot.projects.map((project) =>
        project.id !== activeProject.id
          ? project
          : {
              ...project,
              environments: project.environments.map((environment) =>
                environment.id === activeEnvironment.id
                  ? {
                      ...environment,
                      secrets: environment.secrets.filter(
                        (secret) => secret.id !== secretId,
                      ),
                    }
                  : environment,
              ),
            },
      ),
    }
    try {
      await input.commit(next)
      input.notify('Secret deleted.')
    } catch (cause) {
      input.setError(cause instanceof Error ? cause.message : 'Could not delete this secret.')
    }
  }

  const copyToClipboard = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value)
      window.clearTimeout(input.clipboardTimer.current)
      input.clipboardTimer.current = window.setTimeout(async () => {
        try {
          if ((await navigator.clipboard.readText()) === value) {
            await navigator.clipboard.writeText('')
            input.notify('Clipboard cleared.')
          }
        } catch {
          input.notify(
            'Clipboard auto-clear was blocked by the browser. Clear it manually if needed.',
          )
        }
      }, CLIPBOARD_CLEAR_MS)
      input.notify(`${label} copied. Clipboard clears in 45 seconds.`)
    } catch {
      input.notify(
        'The browser blocked clipboard access. Check this site’s clipboard permission.',
      )
    }
  }

  const copySecret = (secret: VaultSecret) => {
    if (
      input.activeEnvironment?.id === 'production' &&
      !window.confirm('Copy a PRODUCTION secret to your clipboard?')
    ) return
    void copyToClipboard(secret.value, secret.name)
  }

  const handleExport = () => {
    const content = makeExport(input.activeSecrets, input.exportFormat)
    if (!content) {
      input.notify('There are no environment variables in this environment to export.')
      return
    }
    void copyToClipboard(content, `${input.exportFormat.toUpperCase()} export`)
    input.setDialog(null)
  }

  return {
    handleAddSecret,
    resetSecretForm,
    openSecretDialog,
    handleImport,
    removeSecret,
    copyToClipboard,
    copySecret,
    handleExport,
  }
}
