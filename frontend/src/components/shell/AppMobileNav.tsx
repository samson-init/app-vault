import {
  FolderKanban,
  Search,
  Settings2,
  Shield,
  Users,
} from 'lucide-react'
import type { AccountProfile } from '../../features/shared/api'
import type { View } from '../../features/shared/app-routing'

interface AppMobileNavProps {
  view: View
  profile: AccountProfile | null
  onViewChange: (view: View) => void
  onOpenSearch: () => void
}

export default function AppMobileNav({
  view,
  profile,
  onViewChange,
  onOpenSearch,
}: AppMobileNavProps) {
  const isWorkspaceAdmin =
    profile?.workspaceRole === 'owner' || profile?.workspaceRole === 'admin'

  return (
    <nav className='fixed inset-x-0 bottom-0 z-30 hidden h-[calc(64px+env(safe-area-inset-bottom))] items-center justify-around border-t border-[var(--stroke)] bg-[var(--surface-subtle)] px-2 pt-1 pb-[calc(4px+env(safe-area-inset-bottom))] backdrop-blur-2xl max-[760px]:flex' aria-label='Mobile navigation'>
      <button type='button' className={`flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-1 rounded bg-transparent px-2 py-[3px] text-[8px] text-[var(--text-muted)] ${view === 'vault' ? 'text-[var(--primary)]' : ''}`} onClick={() => onViewChange('vault')}>
        <FolderKanban className={view === 'vault' ? 'drop-shadow-[0_0_6px_#7fdda455]' : ''} size={19} /><span>Vault</span>
      </button>
      <button className='flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-1 rounded bg-transparent px-2 py-[3px] text-[8px] text-[var(--text-muted)]' type='button' onClick={onOpenSearch}>
        <Search size={19} /><span>Search</span>
      </button>
      {profile?.workspaceRole ? (
        <button type='button' className={`flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-1 rounded bg-transparent px-2 py-[3px] text-[8px] text-[var(--text-muted)] ${view === 'team' ? 'text-[var(--primary)]' : ''}`} onClick={() => onViewChange('team')}>
          <Users size={19} /><span>Team</span>
        </button>
      ) : (
        <button type='button' className={`flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-1 rounded bg-transparent px-2 py-[3px] text-[8px] text-[var(--text-muted)] ${view === 'shared' ? 'text-[var(--primary)]' : ''}`} onClick={() => onViewChange('shared')}>
          <Users size={19} /><span>Shared</span>
        </button>
      )}
      {isWorkspaceAdmin && (
        <button type='button' className={`flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-1 rounded bg-transparent px-2 py-[3px] text-[8px] text-[var(--text-muted)] ${view === 'audit' ? 'text-[var(--primary)]' : ''}`} onClick={() => onViewChange('audit')}>
          <Shield size={19} /><span>Logs</span>
        </button>
      )}
      <button type='button' className={`flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-1 rounded bg-transparent px-2 py-[3px] text-[8px] text-[var(--text-muted)] ${view === 'settings' ? 'text-[var(--primary)]' : ''}`} onClick={() => onViewChange('settings')}>
        <Settings2 size={19} /><span>Settings</span>
      </button>
    </nav>
  )
}
