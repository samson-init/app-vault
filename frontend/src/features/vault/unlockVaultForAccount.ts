import {
  encryptVault,
  getLocalVaultEnvelope,
  getProjectDirectories,
  persistVaultEnvelope,
  readDirectoryEnvelope,
  saveProjectDirectory,
  unlockSharedProjectEnvelope,
  unlockVault,
  unlockVaultFromEnvelope,
  type VaultDirectoryHandle,
  type VaultEnvelope,
  type VaultProject,
  type VaultSnapshot,
} from './vault'
import {
  getCloudProjectVaults,
  saveCloudVault,
  type AccountProfile,
} from '../shared/api'
import {
  PENDING_PROJECT_SHARE_STORAGE_KEY,
  savePendingProjectShare,
  type PendingProjectShare,
} from '../shared/app-routing'

interface UnlockedVault {
  snapshot: VaultSnapshot
  key: CryptoKey
  salt: string
}

interface UnlockVaultForAccountOptions {
  passphrase: string
  profile: AccountProfile | null
  accessToken: string | null
  directoryHandle: VaultDirectoryHandle | null
  legacyLocalUnlock: boolean
  pendingProjectShare: PendingProjectShare | null
}

interface UnlockVaultForAccountResult {
  vault: UnlockedVault
  pendingShareConsumed: boolean
}

export async function unlockVaultForAccount({
  passphrase,
  profile,
  accessToken,
  directoryHandle,
  legacyLocalUnlock,
  pendingProjectShare,
}: UnlockVaultForAccountOptions): Promise<UnlockVaultForAccountResult> {
  let result: UnlockedVault | null = null
  let sharedEnvelopes: Array<{
    projectId: string
    envelope: VaultEnvelope
  }> = []

  if (profile) {
    if (!accessToken) throw new Error('Your account session expired. Sign in again.')
    const [remote, projectDirectories] = await Promise.all([
      getCloudProjectVaults(accessToken),
      getProjectDirectories(),
    ])
    sharedEnvelopes = remote.projects
      .filter((project) => project.shared)
      .map(({ projectId, envelope }) => ({ projectId, envelope }))

    const localAccountEnvelope = await getLocalVaultEnvelope()
    const legacyLocalEnvelope =
      profile.storageMode === 'local' || profile.storageMode === 'hybrid'
        ? directoryHandle
          ? await readDirectoryEnvelope(directoryHandle)
          : undefined
        : undefined
    const legacyEnvelope =
      remote.legacyEnvelope ?? localAccountEnvelope ?? legacyLocalEnvelope ?? null

    if (legacyEnvelope) {
      result = await unlockVaultFromEnvelope(passphrase, legacyEnvelope)
      const projectsById = new Map<string, VaultProject>(
        result.snapshot.projects.map(
          (project): [string, VaultProject] => [
            project.id,
            {
              ...project,
              ownerId: project.ownerId ?? profile.id,
              storageMode:
                project.storageMode ?? profile.storageMode ?? 'local',
            },
          ],
        ),
      )
      if (
        directoryHandle &&
        (profile.storageMode === 'local' || profile.storageMode === 'hybrid')
      ) {
        for (const project of projectsById.values()) {
          if (
            project.storageMode === 'local' ||
            project.storageMode === 'hybrid'
          ) {
            await saveProjectDirectory(project.id, directoryHandle)
          }
        }
      }

      const localEnvelopes = await Promise.all(
        Object.entries(projectDirectories).map(
          async ([projectId, handle]) => ({
            projectId,
            envelope: await readDirectoryEnvelope(
              handle,
              `devvault-${projectId}.json`,
            ),
          }),
        ),
      )
      const storedEnvelopes = [
        ...remote.projects
          .filter((project) => !project.shared)
          .map((project) => ({
            envelope: project.envelope,
            storageMode: project.storageMode,
          })),
        ...localEnvelopes
          .filter((entry) => entry.envelope)
          .map((entry) => ({
            envelope: entry.envelope as VaultEnvelope,
            storageMode: undefined,
          })),
      ]
      for (const stored of storedEnvelopes) {
        const decrypted = await unlockVaultFromEnvelope(
          passphrase,
          stored.envelope,
        )
        for (const project of decrypted.snapshot.projects) {
          projectsById.set(project.id, {
            ...project,
            storageMode:
              stored.storageMode ?? project.storageMode ?? 'local',
          })
        }
      }
      result.snapshot = {
        email: profile.email,
        projects: [...projectsById.values()],
      }
    } else {
      const localEnvelopes = await Promise.all(
        Object.entries(projectDirectories).map(
          async ([projectId, handle]) => ({
            projectId,
            envelope: await readDirectoryEnvelope(
              handle,
              `devvault-${projectId}.json`,
            ),
          }),
        ),
      )
      const availableEnvelopes = [
        ...remote.projects
          .filter((project) => !project.shared)
          .map((project) => ({
            projectId: project.projectId,
            storageMode: project.storageMode,
            envelope: project.envelope,
          })),
        ...localEnvelopes
          .filter((entry) => entry.envelope)
          .map((entry) => ({
            projectId: entry.projectId,
            storageMode: undefined,
            envelope: entry.envelope as VaultEnvelope,
          })),
      ]
      if (availableEnvelopes.length > 0) {
        result = await unlockVaultFromEnvelope(
          passphrase,
          availableEnvelopes[0].envelope,
        )
        const projectsById = new Map<string, VaultProject>(
          result.snapshot.projects.map(
            (project): [string, VaultProject] => [project.id, project],
          ),
        )
        for (const stored of availableEnvelopes) {
          const decrypted = await unlockVaultFromEnvelope(
            passphrase,
            stored.envelope,
          )
          for (const project of decrypted.snapshot.projects) {
            projectsById.set(project.id, {
              ...project,
              storageMode:
                stored.storageMode ?? project.storageMode ?? 'local',
            })
          }
        }
        result.snapshot = {
          email: profile.email,
          projects: [...projectsById.values()],
        }
      } else {
        result = await unlockVault(passphrase)
      }
    }
  } else {
    if (!legacyLocalUnlock)
      throw new Error('Sign in to unlock your account vault.')
    result = await unlockVault(passphrase)
  }

  let pendingShareConsumed = false
  if (profile && result && sharedEnvelopes.length > 0) {
    const pendingShare =
      savePendingProjectShare() ?? pendingProjectShare
    const projectsById = new Map<string, VaultProject>(
      result.snapshot.projects.map(
        (project): [string, VaultProject] => [project.id, project],
      ),
    )
    for (const shared of sharedEnvelopes) {
      const projectKey =
        projectsById.get(shared.projectId)?.sharedProjectKey ??
        (pendingShare?.projectId === shared.projectId
          ? pendingShare.projectKey
          : undefined)
      if (!projectKey) {
        throw new Error(
          'Open this project’s invitation link on this device to unlock its end-to-end encryption key.',
        )
      }
      const decrypted = await unlockSharedProjectEnvelope(
        projectKey,
        shared.envelope,
      )
      const project = decrypted.projects.find(
        (entry) => entry.id === shared.projectId,
      )
      if (!project) {
        throw new Error(
          'The shared project data does not match its project access grant.',
        )
      }
      projectsById.set(shared.projectId, {
        ...project,
        ownerId: project.ownerId ?? profile.id,
        storageMode: 'cloud',
        sharedProject: true,
        sharedProjectKey: projectKey,
      })
    }
    result.snapshot = {
      email: profile.email,
      projects: [...projectsById.values()],
    }
    const rootEnvelope = {
      ...(await encryptVault(result.snapshot, result.key, result.salt)),
      updatedAt: new Date().toISOString(),
    }
    await persistVaultEnvelope(rootEnvelope, { writeIndexedDb: true })
    if (accessToken && profile.storageMode !== 'local') {
      await saveCloudVault(accessToken, rootEnvelope)
    }
    if (pendingShare) {
      sessionStorage.removeItem(PENDING_PROJECT_SHARE_STORAGE_KEY)
      localStorage.removeItem(PENDING_PROJECT_SHARE_STORAGE_KEY)
      pendingShareConsumed = true
    }
  }

  if (!result)
    throw new Error('No encrypted vault was found for this account.')

  return { vault: result, pendingShareConsumed }
}
