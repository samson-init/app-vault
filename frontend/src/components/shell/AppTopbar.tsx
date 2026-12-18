import { LockKeyhole, Search } from 'lucide-react'
import AccountMenu from './AccountMenu'
import type { AccountProfile } from '../../features/shared/api'
import type { View } from '../../features/shared/app-routing'
import type { VaultProject } from '../../features/vault/vault'

interface AppTopbarProps {
  view: View
  activeProject: VaultProject | null | undefined
  profile: AccountProfile | null
  accountEmail: string
  onOpenSearch: () => void
  onLock: () => void
  onManageAccount: () => void
  onSignOut: () => void
}

const VIEW_LABELS: Partial<Record<View, string>> = {
  vault: 'Projects',
  shared: 'Shared with me',
  team: 'Team',
  audit: 'Audit logs',
  settings: 'Settings',
}

export default function AppTopbar({
  view,
  activeProject,
  profile,
  accountEmail,
  onOpenSearch,
  onLock,
  onManageAccount,
  onSignOut,
}: AppTopbarProps) {
  return (
    <header className='sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-[var(--stroke)] bg-[var(--surface)] px-4 sm:px-7 lg:px-10'>
      <div className='flex min-w-0 items-center gap-2 text-sm'>
        <span className='shrink-0 text-[var(--text-muted)]'>DevVault</span>
        <span aria-hidden='true' className='text-[var(--text-muted)]'>/</span>
        <span className='truncate font-medium text-[var(--text-primary)]'>
          {view === 'vault' && activeProject
            ? activeProject.name
            : VIEW_LABELS[view] ?? 'Workspace'}
        </span>
      </div>

      <div className='flex shrink-0 items-center gap-2'>
        <button
          type='button'
          className='inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]'
          onClick={onOpenSearch}
          aria-label='Search secrets and projects'
        >
          <Search size={17} />
          <span className='hidden sm:inline'>Search</span>
          <kbd className='hidden rounded border border-[var(--stroke)] bg-[var(--surface)] px-1.5 py-0.5 text-xs text-[var(--text-muted)] md:inline'>
            /
          </kbd>
        </button>
        <button
          type='button'
          className='grid size-10 place-items-center rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]'
          onClick={onLock}
          aria-label='Lock vault'
          title='Lock vault'
        >
          <LockKeyhole size={17} />
        </button>
        <AccountMenu
          profile={profile}
          email={accountEmail}
          onManageAccount={onManageAccount}
          onSignOut={onSignOut}
        />
      </div>
    </header>
  )
}
