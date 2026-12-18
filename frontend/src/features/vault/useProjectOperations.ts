import type { Dispatch, FormEvent, SetStateAction } from 'react'
import type { Dialog } from '../shared/app-routing'
import type { StorageMode } from '../shared/api'
import type {
  VaultDirectoryHandle,
  VaultEnvironment,
  VaultProject,
  VaultSnapshot,
} from './vault'
import { buildProject, newId } from './vault.utils'

interface ProjectOperationsInput {
  snapshot: VaultSnapshot | null
  activeProject: VaultProject | null
  environmentToDelete: VaultEnvironment | null
  activeEnvironmentId: string
  canCreateProjects: boolean
  canDeleteEnvironment: boolean
  projectName: string
  projectDescription: string
  projectStorageMode: StorageMode
  projectDirectoryHandle: VaultDirectoryHandle | null
  environmentPreset: string
  environmentName: string
  deleteEnvironmentConfirmation: string
  ownerId?: string
  confirmVaultPassphrase: (purpose: string) => Promise<boolean>
  commit: (
    next: VaultSnapshot,
    newProjectDirectory?: { projectId: string; handle: VaultDirectoryHandle },
  ) => Promise<void>
  notify: (message: string) => void
  setDialog: Dispatch<SetStateAction<Dialog>>
  setError: Dispatch<SetStateAction<string>>
  setActiveProjectId: Dispatch<SetStateAction<string>>
  setActiveEnvironmentId: Dispatch<SetStateAction<string>>
  setProjectName: Dispatch<SetStateAction<string>>
  setProjectDescription: Dispatch<SetStateAction<string>>
  setProjectStorageMode: Dispatch<SetStateAction<StorageMode>>
  setProjectDirectoryHandle: Dispatch<SetStateAction<VaultDirectoryHandle | null>>
  setDirectoryError: Dispatch<SetStateAction<string>>
  setEnvironmentName: Dispatch<SetStateAction<string>>
  setEnvironmentPreset: Dispatch<SetStateAction<string>>
  setDeleteEnvironmentId: Dispatch<SetStateAction<string | null>>
  setDeleteEnvironmentConfirmation: Dispatch<SetStateAction<string>>
  setDeleteEnvironmentError: Dispatch<SetStateAction<string>>
}

const COMMON_ENVIRONMENTS = [
  { id: 'development', name: 'Development' },
  { id: 'staging', name: 'Staging' },
  { id: 'production', name: 'Production' },
]

export function useProjectOperations(input: ProjectOperationsInput) {
  const handleCreateProject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = input.projectName.trim()
    if (!name || !input.snapshot) return
    if (!input.canCreateProjects) {
      input.setError('Only workspace administrators can create projects.')
      return
    }
    if (
      (input.projectStorageMode === 'local' || input.projectStorageMode === 'hybrid') &&
      !input.projectDirectoryHandle
    ) {
      input.setError('Choose a folder for this project before creating a Local or Hybrid vault.')
      return
    }
    if (!(await input.confirmVaultPassphrase('create this project'))) return
    const project = buildProject(
      name,
      input.projectDescription.trim(),
      input.projectStorageMode,
      input.ownerId,
    )
    try {
      await input.commit(
        { ...input.snapshot, projects: [...input.snapshot.projects, project] },
        input.projectDirectoryHandle
          ? { projectId: project.id, handle: input.projectDirectoryHandle }
          : undefined,
      )
      input.setActiveProjectId(project.id)
      input.setActiveEnvironmentId('')
      input.setProjectName('')
      input.setProjectDescription('')
      input.setProjectStorageMode('local')
      input.setProjectDirectoryHandle(null)
      input.setDirectoryError('')
      input.setDialog(null)
      input.notify('Project created. Add an environment when you are ready.')
    } catch (cause) {
      input.setError(cause instanceof Error ? cause.message : 'Could not create project.')
    }
  }

  const handleAddEnvironment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const { snapshot, activeProject } = input
    if (!snapshot || !activeProject) return
    const name =
      input.environmentPreset === 'custom'
        ? input.environmentName.trim()
        : (COMMON_ENVIRONMENTS.find(({ id }) => id === input.environmentPreset)?.name ?? '')
    if (!name) {
      input.setError('Choose a common environment or enter a custom name.')
      return
    }
    if (activeProject.environments.some((environment) => environment.name.toLowerCase() === name.toLowerCase())) {
      input.setError('An environment with this name already exists in this project.')
      return
    }
    if (
      !(await input.confirmVaultPassphrase('add this environment'))
    ) {
      return
    }
    const environment: VaultEnvironment = {
      id: input.environmentPreset === 'custom' ? newId() : input.environmentPreset,
      name,
      secrets: [],
    }
    const next = {
      ...snapshot,
      projects: snapshot.projects.map((project) =>
        project.id === activeProject.id
          ? { ...project, environments: [...project.environments, environment] }
          : project,
      ),
    }
    try {
      await input.commit(next)
      input.setActiveEnvironmentId(environment.id)
      input.setEnvironmentName('')
      input.setEnvironmentPreset('')
      input.setDialog(null)
      input.notify(`${environment.name} environment added.`)
    } catch (cause) {
      input.setError(cause instanceof Error ? cause.message : 'Could not add environment.')
    }
  }

  const handleDeleteEnvironment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!input.canDeleteEnvironment) {
      input.setDeleteEnvironmentError('Only workspace owners and admins can delete environments.')
      return
    }
    const { snapshot, activeProject, environmentToDelete } = input
    if (!snapshot || !activeProject || !environmentToDelete) {
      input.setDeleteEnvironmentError('The selected environment is no longer available.')
      return
    }
    if (input.deleteEnvironmentConfirmation !== environmentToDelete.name) {
      input.setDeleteEnvironmentError(`Type "${environmentToDelete.name}" exactly to confirm deletion.`)
      return
    }
    const remainingEnvironments = activeProject.environments.filter(
      (environment) => environment.id !== environmentToDelete.id,
    )
    const next = {
      ...snapshot,
      projects: snapshot.projects.map((project) =>
        project.id === activeProject.id
          ? { ...project, environments: remainingEnvironments }
          : project,
      ),
    }
    try {
      await input.commit(next)
      if (input.activeEnvironmentId === environmentToDelete.id) {
        input.setActiveEnvironmentId(remainingEnvironments[0]?.id ?? '')
      }
      input.setDeleteEnvironmentId(null)
      input.setDeleteEnvironmentConfirmation('')
      input.setDeleteEnvironmentError('')
      input.setDialog(null)
      input.notify(`${environmentToDelete.name} environment deleted.`)
    } catch (cause) {
      input.setDeleteEnvironmentError(
        cause instanceof Error ? cause.message : 'Could not delete the environment.',
      )
    }
  }

  const openEnvironmentDialog = () => {
    input.setEnvironmentPreset('')
    input.setEnvironmentName('')
    input.setError('')
    input.setDialog('environment')
  }

  return {
    handleCreateProject,
    handleAddEnvironment,
    handleDeleteEnvironment,
    openEnvironmentDialog,
  }
}
