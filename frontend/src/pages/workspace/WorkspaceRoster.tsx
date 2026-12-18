import { useState, type FormEvent } from 'react'
import { ShieldAlert, Users, X } from 'lucide-react'
import { updateWorkspaceMemberRole, type WorkspaceMember, type WorkspaceRole } from '../../features/shared/api'

interface WorkspaceRosterProps {
  accessToken: string
  members: WorkspaceMember[]
  error: string
  canManageRoles: boolean
  onRoleUpdated: () => void
}

const ASSIGNABLE_ROLES: Exclude<WorkspaceRole, 'owner'>[] = [
  'admin',
  'member',
  'developer',
  'product_owner',
  'product_manager',
]

function roleLabel(role: WorkspaceRole): string {
  return role.replace('_', ' ')
}

export default function WorkspaceRoster({
  accessToken,
  members,
  error,
  canManageRoles,
  onRoleUpdated,
}: WorkspaceRosterProps) {
  const [selected, setSelected] = useState<{
    userId: string
    role: Exclude<WorkspaceRole, 'owner'>
  } | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)

  const submitRoleChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selected) return
    setBusy(true)
    setActionError('')
    try {
      await updateWorkspaceMemberRole(
        accessToken,
        selected.userId,
        selected.role,
        currentPassword,
      )
      setSelected(null)
      setCurrentPassword('')
      onRoleUpdated()
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : 'Could not update this role.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <section
        className='mb-5 overflow-hidden rounded-xl border border-[var(--stroke)] bg-[var(--surface)]'
        aria-labelledby='workspace-roster-heading'
      >
        <div className='flex items-center justify-between gap-3 border-b border-[var(--stroke)] px-4 py-4 sm:px-5'>
          <div>
            <h2 className='text-base font-semibold text-[var(--text-primary)]' id='workspace-roster-heading'>Team members</h2>
            <p className='mt-1 text-sm leading-relaxed text-[var(--text-muted)]'>
              Names, workspace roles, and join dates. Email addresses are not
              displayed.
            </p>
          </div>
          <span className='whitespace-nowrap rounded-full bg-[var(--surface-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-muted)]'>{members.length} people</span>
        </div>
        {members.length > 0 ? (
          <div className='grid'>
            {members.map((member) => (
              <article className='flex min-h-14 items-center gap-3 border-b border-[var(--stroke)] px-4 py-3 last:border-b-0 sm:px-5' key={member.userId}>
                <span className='grid size-9 shrink-0 place-items-center rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] text-sm font-bold text-[var(--primary)]'>
                  {(member.displayName || 'M').slice(0, 1).toUpperCase()}
                </span>
                <span className='flex min-w-0 flex-1 flex-col gap-1'>
                  <strong className='overflow-hidden text-ellipsis whitespace-nowrap text-sm font-semibold text-[var(--text-primary)]'>{member.displayName || 'Workspace member'}</strong>
                  <small className='text-xs text-[var(--text-muted)]'>
                    Joined{' '}
                    {new Intl.DateTimeFormat(undefined, {
                      dateStyle: 'medium',
                    }).format(new Date(member.joinedAt))}
                  </small>
                </span>
                {canManageRoles && member.role !== 'owner' ? (
                  <label>
                    <span className='sr-only'>
                      Role for {member.displayName || 'workspace member'}
                    </span>
                    <select
                      className='min-h-10 max-w-[180px] rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] py-2 pr-7 pl-3 text-sm capitalize text-[var(--text-primary)] outline-none focus:border-[var(--focus-ring)]'
                      value={member.role}
                      onChange={(event) =>
                        setSelected({
                          userId: member.userId,
                          role: event.target
                            .value as Exclude<WorkspaceRole, 'owner'>,
                        })
                      }
                    >
                      {ASSIGNABLE_ROLES.map((role) => (
                        <option key={role} value={role}>
                          {roleLabel(role)}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <span className={`rounded-full border px-3 py-1.5 text-xs font-medium capitalize ${member.role === 'owner' || member.role === 'admin' ? 'border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--secondary)]' : 'border-[var(--stroke)] bg-[var(--surface)] text-[var(--text-muted)]'}`}>
                    {roleLabel(member.role)}
                  </span>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p className='m-0 p-5 text-sm text-[var(--text-muted)]'>
            {error || 'Team membership information is not available yet.'}
          </p>
        )}
      </section>
      {selected && (
        <div
          className='fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-md'
          role='presentation'
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null)
          }}
        >
          <section
            className='w-full max-w-[560px] overflow-y-auto rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] p-5 shadow-2xl sm:p-6'
            role='dialog'
            aria-modal='true'
            aria-labelledby='workspace-role-dialog-title'
          >
            <div className='mb-5 flex items-start justify-between gap-4'>
              <div>
                <p className='mb-2 text-xs font-semibold tracking-[0.12em] text-[var(--primary)]'>WORKSPACE ACCESS</p>
                <h2 className='text-xl font-semibold text-[var(--text-primary)]' id='workspace-role-dialog-title'>Update member role</h2>
              </div>
              <button
                type='button'
                className='grid size-10 shrink-0 place-items-center rounded-lg border border-[var(--stroke)] text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                aria-label='Close role update'
                onClick={() => setSelected(null)}
              >
                <X size={17} />
              </button>
            </div>
            <form className='grid gap-3' onSubmit={submitRoleChange}>
              <p className='text-sm leading-relaxed text-[var(--text-muted)]'>
                Set this member’s single organization role to{' '}
                <strong>{roleLabel(selected.role)}</strong>. System
                administrator access is managed separately and cannot be
                changed here.
              </p>
              <label className='grid gap-1.5 text-sm font-medium text-[var(--text-primary)]' htmlFor='workspace-role-password'>
                Confirm your account password
              </label>
              <input
                id='workspace-role-password'
                type='password'
                className='min-h-11 rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--focus-ring)]'
                autoComplete='current-password'
                required
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
              {actionError && (
                <div role='alert' className='flex items-start gap-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2.5 text-sm text-[var(--danger)]'>
                  <ShieldAlert size={15} />
                  {actionError}
                </div>
              )}
              <div className='mt-2 flex justify-end gap-2 border-t border-[var(--stroke)] pt-4'>
                <button
                  type='button'
                  className='min-h-11 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] px-4 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-raised)] disabled:opacity-50'
                  onClick={() => setSelected(null)}
                  disabled={busy}
                >
                  Cancel
                </button>
                <button
                  type='submit'
                  className='inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--page-bg)] transition-opacity hover:opacity-90 disabled:opacity-50'
                  disabled={busy}
                >
                  <Users size={15} />
                  {busy ? 'Saving…' : 'Save role'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  )
}
