import { useState, type FormEvent } from 'react'
import { Check, Copy, Shield, ShieldAlert, Users } from 'lucide-react'
import { inviteWorkspaceMember, type CreatedInvitation } from '../shared/api'
import { createSharedProjectEnvelope, type VaultProject } from '../vault/vault'

interface InviteToProjectDialogProps {
  accessToken: string
  email: string
  projects: VaultProject[]
  activeProjectId: string
  error: string
  onClose: () => void
  onProjectShared: (project: VaultProject) => Promise<void>
  onInvitationCreated: () => void
  onCopy: (value: string, label: string) => void
}

const INVITABLE_ROLES = [
  { value: 'member', label: 'Member' },
  { value: 'developer', label: 'Developer' },
  { value: 'product_owner', label: 'Product owner' },
  { value: 'product_manager', label: 'Product manager' },
  { value: 'admin', label: 'Workspace admin' },
] as const

export default function InviteToProjectDialog({
  accessToken,
  email,
  projects,
  activeProjectId,
  error,
  onClose,
  onProjectShared,
  onInvitationCreated,
  onCopy,
}: InviteToProjectDialogProps) {
  const [inviteEmail, setInviteEmail] = useState('')
  const [projectId, setProjectId] = useState(
    projects.some((project) => project.id === activeProjectId)
      ? activeProjectId
      : (projects[0]?.id ?? ''),
  )
  const [role, setRole] =
    useState<(typeof INVITABLE_ROLES)[number]['value']>('developer')
  const [invitation, setInvitation] = useState<CreatedInvitation | null>(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const project = projects.find((item) => item.id === projectId)
    if (!project) {
      setFormError('Choose a project to share.')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const { project: sharedProject, envelope } =
        await createSharedProjectEnvelope(project, email)
      const created = await inviteWorkspaceMember(accessToken, {
        email: inviteEmail,
        projectId: project.id,
        projectName: project.name,
        role,
        storageMode:
          project.storageMode === 'hybrid' ? 'hybrid' : 'cloud',
        envelope,
      })
      const registrationUrl = new URL(created.registrationUrl)
      registrationUrl.hash = new URLSearchParams({
        projectId: project.id,
        projectKey: sharedProject.sharedProjectKey ?? '',
      }).toString()
      setInvitation({ ...created, registrationUrl: registrationUrl.toString() })
      await onProjectShared(sharedProject)
      onInvitationCreated()
    } catch (cause) {
      setFormError(
        cause instanceof Error
          ? cause.message
          : 'Could not create the project invitation.',
      )
    } finally {
      setBusy(false)
    }
  }

  if (invitation) {
    return (
      <div className='flex flex-col items-stretch'>
        <div className='mb-4 flex items-center gap-3 rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] p-3'>
          <span className='grid size-9 place-items-center rounded-lg bg-[var(--primary)] text-[var(--page-bg)]'>
            <Check size={18} />
          </span>
          <div className='flex min-w-0 flex-col gap-[3px]'>
            <strong className='text-sm font-semibold text-[var(--text-primary)]'>Project invitation ready</strong>
            <small className='text-xs text-[var(--text-muted)]'>
              {invitation.email} · {invitation.role.replace('_', ' ')} ·{' '}
              {invitation.projectName}
            </small>
            <small className='text-xs text-[var(--secondary)]'>
              {invitation.note}
            </small>
          </div>
        </div>
        <label className='mb-2 text-sm font-medium text-[var(--text-primary)]' htmlFor='invitation-link'>Secure invitation link</label>
        <div className='flex items-center gap-1.5'>
          <input
            className='mb-0 min-h-11 min-w-0 flex-1 rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 font-mono text-xs text-[var(--text-primary)]'
            id='invitation-link'
            readOnly
            value={invitation.registrationUrl}
          />
          <button
            type='button'
            className='inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--stroke)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-subtle)]'
            onClick={() => onCopy(invitation.registrationUrl, 'Invitation link')}
          >
            <Copy size={14} /> Copy
          </button>
        </div>
        <div className='mt-3 flex items-start gap-2 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] p-3 text-xs leading-relaxed text-[var(--text-muted)]'>
          <Shield className='mt-px shrink-0 text-[var(--secondary)]' size={16} />
          <span className='min-w-0 [overflow-wrap:anywhere]'>
            The project key is kept in the link fragment and is not sent to
            DevVault’s API. Anyone with the full link can open the project;
            removing access cannot erase data already downloaded.
          </span>
        </div>
        {formError && (
          <div role='alert' className='mb-3 flex items-start gap-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2.5 text-sm leading-relaxed text-[var(--danger)]'>
            <ShieldAlert className='shrink-0' size={15} />
            {formError}
          </div>
        )}
        <div className='mt-3 flex justify-end gap-2 border-t border-[var(--stroke)] pt-4'>
          <button
            type='button'
            className='inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--page-bg)] transition-opacity hover:opacity-90'
            onClick={onClose}
          >
            Done
          </button>
        </div>
      </div>
    )
  }

  return (
    <form className='flex flex-col items-stretch' onSubmit={(event) => void handleSubmit(event)}>
      <p className='-mt-1 mb-4 text-sm leading-relaxed text-[var(--text-muted)]'>
        Invite someone to one encrypted project. Their selected role is their
        organization role; they can create environments and manage secrets in
        shared projects, but only admins can create new projects.
      </p>
      <label className='mb-2 text-sm font-medium text-[var(--text-primary)]' htmlFor='invite-project'>Project</label>
      <select
        id='invite-project'
        className='mb-4 min-h-11 w-full rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20'
        required
        value={projectId}
        onChange={(event) => setProjectId(event.target.value)}
      >
        {projects.map((project) => (
          <option key={project.id} value={project.id}>
            {project.name}
          </option>
        ))}
      </select>
      <label className='mb-2 text-sm font-medium text-[var(--text-primary)]' htmlFor='invite-email'>Teammate email</label>
      <input
        className='mb-4 min-h-11 w-full rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20'
        id='invite-email'
        type='email'
        required
        autoFocus
        value={inviteEmail}
        onChange={(event) => setInviteEmail(event.target.value)}
        placeholder='teammate@company.com'
      />
      <label className='mb-2 text-sm font-medium text-[var(--text-primary)]' htmlFor='invite-role'>Organization role</label>
      <select
        id='invite-role'
        className='mb-4 min-h-11 w-full rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20'
        value={role}
        onChange={(event) =>
          setRole(event.target.value as (typeof INVITABLE_ROLES)[number]['value'])
        }
      >
        {INVITABLE_ROLES.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <div className='mt-3 flex items-start gap-2 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] p-3 text-xs leading-relaxed text-[var(--text-muted)]'>
        <Shield className='mt-px shrink-0 text-[var(--secondary)]' size={16} />
        <span className='min-w-0 [overflow-wrap:anywhere]'>
          A separate project key encrypts shared data. Keep the copied link
          private; anyone with it can access the project.
        </span>
      </div>
      {(error || formError) && (
        <div role='alert' className='mb-3 flex items-start gap-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2.5 text-sm leading-relaxed text-[var(--danger)]'>
          <ShieldAlert className='shrink-0' size={15} />
          {formError || error}
        </div>
      )}
      <div className='mt-3 flex justify-end gap-2 border-t border-[var(--stroke)] pt-4'>
        <button
          type='button'
          className='min-h-11 rounded-lg border border-[var(--stroke)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-subtle)]'
          onClick={onClose}
        >
          Cancel
        </button>
        <button
          type='submit'
          className='inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--page-bg)] transition-opacity hover:opacity-90 disabled:opacity-50'
          disabled={busy || projects.length === 0}
        >
          <Users size={15} />
          {busy ? 'Creating link…' : 'Create project invite'}
        </button>
      </div>
    </form>
  )
}
