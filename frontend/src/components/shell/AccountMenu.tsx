import { useEffect, useRef, useState } from 'react'
import { LogOut, Settings2, UserRound } from 'lucide-react'
import type { AccountProfile } from '../../features/shared/api'

interface AccountMenuProps {
  profile: AccountProfile | null
  email?: string
  onManageAccount: () => void
  onSignOut: () => void
}

function getRoleLabel(profile: AccountProfile | null): string {
  if (!profile) return 'Local vault'
  if (profile.role === 'system_admin') return 'System administrator'
  if (!profile.workspaceRole) return 'Personal account'

  return profile.workspaceRole
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export default function AccountMenu({
  profile,
  email,
  onManageAccount,
  onSignOut,
}: AccountMenuProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const accountEmail = profile?.email ?? email
  const accountName = accountEmail?.split('@')[0] ?? 'Local vault'
  const initials =
    accountName
      .split(/[.\-_ ]/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || 'U'

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div className='relative' ref={containerRef}>
      <button
        type='button'
        className='grid size-10 place-items-center rounded-full border border-[var(--stroke)] bg-[var(--surface-raised)] text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--primary)] hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]'
        aria-label='Open account menu'
        aria-haspopup='menu'
        aria-expanded={open}
        aria-controls='account-menu'
        onClick={() => setOpen((current) => !current)}
      >
        {accountEmail ? (
          <span aria-hidden='true'>{initials}</span>
        ) : (
          <UserRound size={18} aria-hidden='true' />
        )}
      </button>
      {open && (
        <div
          className='absolute top-full right-0 z-50 mt-2 w-[min(19rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] shadow-[0_20px_60px_#0003]'
          id='account-menu'
          role='menu'
          aria-label='Account'
        >
          <div className='flex items-center gap-3 border-b border-[var(--stroke)] p-4'>
            <span className='grid size-11 shrink-0 place-items-center rounded-full bg-[var(--surface-subtle)] text-sm font-semibold text-[var(--secondary)]'>
              {initials}
            </span>
            <span className='flex min-w-0 flex-col gap-1'>
              <strong className='overflow-hidden text-ellipsis whitespace-nowrap text-sm font-semibold text-[var(--text-primary)]'>
                {accountName}
              </strong>
              <span className='overflow-hidden text-ellipsis whitespace-nowrap text-xs text-[var(--text-muted)]'>
                {accountEmail ?? 'Encrypted local vault'}
              </span>
              <span className='text-xs font-medium text-[var(--secondary)]'>
                {getRoleLabel(profile)}
              </span>
            </span>
          </div>
          <button
            type='button'
            className='flex min-h-12 w-full items-center gap-3 px-4 text-left text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-subtle)]'
            role='menuitem'
            onClick={() => {
              setOpen(false)
              onManageAccount()
            }}
          >
            <Settings2 size={18} className='text-[var(--text-muted)]' />
            Manage account
          </button>
          <button
            type='button'
            className='flex min-h-12 w-full items-center gap-3 border-t border-[var(--stroke)] px-4 text-left text-sm font-medium text-[var(--danger)] transition-colors hover:bg-[var(--danger-soft)]'
            role='menuitem'
            onClick={() => {
              setOpen(false)
              onSignOut()
            }}
          >
            <LogOut size={18} />
            {profile ? 'Sign out' : 'Lock vault'}
          </button>
        </div>
      )}
    </div>
  )
}
