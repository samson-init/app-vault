import { useCallback, type Dispatch, type SetStateAction } from 'react'
import {
  saveCloudProjectVault,
  saveCloudVault,
  type AccountProfile,
} from '../shared/api'
import type { VaultDirectoryHandle, VaultSnapshot } from './vault'
import {
  createSharedProjectEnvelope,
  encryptVault,
  getProjectDirectories,
  persistVaultEnvelope,
  saveProjectDirectory,
  writeDirectoryEnvelope,
} from './vault'

interface VaultCommitOptions {
  snapshot: VaultSnapshot | null
  vaultKey: CryptoKey | null
  vaultSalt: string | null
  profile: AccountProfile | null
  accessToken: string | null
  directoryHandle: VaultDirectoryHandle | null
  setSnapshot: Dispatch<SetStateAction<VaultSnapshot | null>>
  notify: (message: string) => void
}

export function useVaultCommit({
  snapshot,
  vaultKey,
  vaultSalt,
  profile,
  accessToken,
  directoryHandle,
  setSnapshot,
  notify,
}: VaultCommitOptions) {
  return useCallback(
    async (
      next: VaultSnapshot,
      newProjectDirectory?: {
        projectId: string
        handle: VaultDirectoryHandle
      },
    ) => {
      if (!vaultKey || !vaultSalt)
        throw new Error('Vault is locked. Unlock it before making changes.')
      if (!profile) {
        const envelope = {
          ...(await encryptVault(next, vaultKey, vaultSalt)),
          updatedAt: new Date().toISOString(),
        }
        await persistVaultEnvelope(envelope, {
          directory: directoryHandle,
          writeIndexedDb: true,
        })
        setSnapshot(next)
        return
      }

      const directoryHandles = await getProjectDirectories()
      if (newProjectDirectory) {
        directoryHandles[newProjectDirectory.projectId] =
          newProjectDirectory.handle
        await saveProjectDirectory(
          newProjectDirectory.projectId,
          newProjectDirectory.handle,
        )
      }
      const changedProjects = next.projects.filter((project) => {
        const previous = snapshot?.projects.find(
          (item) => item.id === project.id,
        )
        return !previous || JSON.stringify(previous) !== JSON.stringify(project)
      })
      let cloudSyncFailed = false
      for (const project of changedProjects) {
        const mode = project.storageMode ?? profile.storageMode ?? 'local'
        const projectEnvelope = {
          ...(await encryptVault(
            { email: next.email, projects: [project] },
            vaultKey,
            vaultSalt,
          )),
          updatedAt: new Date().toISOString(),
        }
        const sharedEnvelope = project.sharedProject
          ? {
              ...(await createSharedProjectEnvelope(project, next.email))
                .envelope,
              updatedAt: new Date().toISOString(),
            }
          : null
        if (mode === 'local' || mode === 'hybrid') {
          const handle = directoryHandles[project.id]
          if (!handle) {
            throw new Error(
              `Select the folder for “${project.name}” before saving its local vault.`,
            )
          }
          await writeDirectoryEnvelope(
            handle,
            projectEnvelope,
            `devvault-${project.id}.json`,
          )
        }
        if (project.sharedProject) {
          if (!accessToken || !sharedEnvelope)
            throw new Error('Sign in again before syncing this shared project.')
          try {
            await saveCloudProjectVault(
              accessToken,
              project.id,
              mode === 'local' ? 'cloud' : mode,
              sharedEnvelope,
            )
          } catch (cause) {
            if (mode === 'cloud') throw cause
            cloudSyncFailed = true
          }
        } else if (mode === 'cloud' || mode === 'hybrid') {
          if (!accessToken)
            throw new Error(
              'Your account session has expired. Sign in again to sync this project.',
            )
          try {
            await saveCloudProjectVault(
              accessToken,
              project.id,
              mode,
              projectEnvelope,
            )
          } catch (cause) {
            if (mode === 'cloud') throw cause
            cloudSyncFailed = true
          }
        }
      }
      const keyEnvelope = {
        ...(await encryptVault(next, vaultKey, vaultSalt)),
        updatedAt: new Date().toISOString(),
      }
      await persistVaultEnvelope(keyEnvelope, { writeIndexedDb: true })
      if (accessToken && profile.storageMode !== 'local') {
        await saveCloudVault(accessToken, keyEnvelope)
      }
      setSnapshot(next)
      if (cloudSyncFailed) {
        notify(
          'Saved to the selected project folder. Cloud sync failed; its local copy is unchanged.',
        )
      }
    },
    [
      accessToken,
      directoryHandle,
      notify,
      profile,
      setSnapshot,
      snapshot,
      vaultKey,
      vaultSalt,
    ],
  )
}
