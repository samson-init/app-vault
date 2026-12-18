import type { ReactNode } from 'react'
import {
  ArrowDownToLine,
  ChevronDown,
  CircleHelp,
  Database,
  FileCode2,
  FolderKanban,
  KeyRound,
  LockKeyhole,
  Plus,
  Shield,
  ShieldAlert,
  Terminal,
  Trash2,
  Users,
  WandSparkles,
} from 'lucide-react'
import type { AccountProfile, WorkspaceDetails } from '../../features/shared/api'
import type { VaultEnvironment, VaultProject, VaultSecret } from '../../features/vault/vault'
import type { ExportFormat } from '../../features/vault/vault.utils'
import SecretList from '../../features/vault/SecretList'

function getEnvironmentStyles(name: string) {
  const normalized = name.toLowerCase()
  if (normalized.includes('prod')) {
    return {
      activeTab: 'border-b-[var(--danger)]',
      dot: 'bg-[var(--danger)]',
      count: 'bg-[var(--danger-soft)] text-[var(--danger)]',
      status: 'text-[var(--danger)]',
      statusDot: 'bg-[var(--danger)]',
    }
  }
  if (normalized.includes('stag')) {
    return {
      activeTab: 'border-b-[var(--tertiary)]',
      dot: 'bg-[var(--tertiary)]',
      count: 'bg-[var(--surface-subtle)] text-[var(--tertiary)]',
      status: 'text-[var(--tertiary)]',
      statusDot: 'bg-[var(--tertiary)]',
    }
  }
  return {
    activeTab: 'border-b-[var(--primary)]',
    dot: 'bg-[var(--primary)]',
    count: 'bg-[var(--surface-subtle)] text-[var(--primary)]',
    status: 'text-[var(--primary)]',
    statusDot: 'bg-[var(--primary)]',
  }
}

interface VaultDashboardPageProps {
  profile: AccountProfile | null
  activeProject: VaultProject | null
  activeEnvironment: VaultEnvironment | null
  activeEnvironmentId: string
  activeSecrets: VaultSecret[]
  missingByEnvironment: Array<{ environment: VaultEnvironment; missing: string[] }>
  canCreateProjects: boolean
  canDeleteEnvironment: boolean
  projectCount: number
  environmentCount: number
  secretCount: number
  workspaceDetails: WorkspaceDetails | null
  workspaceError: string
  workspaceRoster: ReactNode
  visibleSecrets: Set<string>
  onSetWorkspaceError: (message: string) => void
  onOpenInvite: () => void
  onOpenProject: () => void
  onOpenImport: () => void
  onOpenSecret: (secret?: VaultSecret) => void
  onOpenExport: (format: ExportFormat) => void
  onEnvironmentChange: (environmentId: string) => void
  onAddEnvironment: () => void
  onDeleteEnvironment: (environmentId: string) => void
  onToggleReveal: (id: string, revealed: boolean) => void
  onCopySecret: (secret: VaultSecret) => void
  onCopyUsername: (username: string, secretName: string) => void
  onEditSecret: (secret: VaultSecret) => void
  onRemoveSecret: (secretId: string) => void
}

export default function VaultDashboardPage({
  profile,
  activeProject,
  activeEnvironment,
  activeEnvironmentId,
  activeSecrets,
  missingByEnvironment,
  canCreateProjects,
  canDeleteEnvironment,
  projectCount,
  environmentCount,
  secretCount,
  workspaceDetails,
  workspaceError,
  workspaceRoster,
  visibleSecrets,
  onSetWorkspaceError,
  onOpenInvite,
  onOpenProject,
  onOpenImport,
  onOpenSecret,
  onOpenExport,
  onEnvironmentChange,
  onAddEnvironment,
  onDeleteEnvironment,
  onToggleReveal,
  onCopySecret,
  onCopyUsername,
  onEditSecret,
  onRemoveSecret,
}: VaultDashboardPageProps) {
  const isWorkspaceAdmin =
    profile?.workspaceRole === 'owner' || profile?.workspaceRole === 'admin'

  return (
    <section
      className='mx-auto w-full max-w-[1120px] min-w-0 px-4 pt-7 pb-[calc(28px+env(safe-area-inset-bottom))] sm:px-7 sm:pt-10 lg:px-11 lg:pb-16'
      aria-label='Project dashboard'
    >
      {isWorkspaceAdmin && (
        <div className='relative mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--stroke)] bg-[var(--surface)] p-3 sm:gap-4 sm:px-4'>
          <div className='mr-auto flex min-w-full items-center gap-[9px] sm:min-w-[190px]'>
            <span className='grid size-9 shrink-0 place-items-center rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--primary)]'>
              <Users size={17} />
            </span>
            <span className='flex min-w-0 flex-col gap-1'>
              <strong className='text-sm font-semibold text-[var(--text-primary)]'>Your workspace</strong>
              <small className='text-xs text-[var(--text-muted)]'>Membership counts are separate from project secret access.</small>
            </span>
          </div>
          <div className='ml-12 flex min-w-12 flex-col gap-1 border-l border-[var(--stroke)] pl-3 sm:ml-0'>
            <strong className='font-[Manrope,sans-serif] text-base leading-none text-[var(--primary)]'>{workspaceDetails?.members.length ?? '—'}</strong>
            <span className='text-xs text-[var(--text-muted)]'>Joined</span>
          </div>
          <div className='flex min-w-12 flex-col gap-1 border-l border-[var(--stroke)] pl-3'>
            <strong className='font-[Manrope,sans-serif] text-base leading-none text-[var(--tertiary)]'>
              {workspaceDetails?.invitations.filter(
                (invitation) => invitation.status === 'pending',
              ).length ?? '—'}
            </strong>
            <span className='text-xs text-[var(--text-muted)]'>Invited</span>
          </div>
          <button
            type='button'
            className='ml-auto inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] px-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-raised)]'
            onClick={() => {
              onSetWorkspaceError('')
              onOpenInvite()
            }}
          >
            <Plus size={15} /> Invite teammate
          </button>
          {workspaceError && (
            <p role='status' className='absolute right-3 bottom-[-17px] m-0 text-xs text-[var(--danger)] max-sm:static max-sm:w-full'>
              {workspaceError}
            </p>
          )}
        </div>
      )}
      {workspaceRoster}
      {activeProject ? (
        <>
          <div className='mb-[18px] flex flex-col items-start justify-between gap-[15px] sm:mb-6 sm:flex-row sm:items-end sm:gap-[18px]'>
            <div>
              <p className='mb-2 text-xs font-semibold tracking-[0.12em] text-[var(--primary)]'>
                PROJECT VAULT <span>·</span>{' '}
                {activeProject.sharedProject ? 'SHARED' : 'PERSONAL'}
              </p>
              <h1 className='font-[Manrope,sans-serif] text-2xl leading-tight font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl'>
                {activeProject.name}
              </h1>
              <p className='mt-2 max-w-[440px] text-sm leading-relaxed text-[var(--text-muted)]'>
                {activeProject.description ||
                  (activeProject.sharedProject
                    ? 'A shared, encrypted project for your team’s environments and secrets.'
                    : 'Your environment secrets, organized and encrypted.')}
              </p>
            </div>
            <div className='flex w-full gap-2 sm:w-auto'>
              {activeEnvironment && (
                <>
                  <button
                    type='button'
                    className='inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] px-4 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-raised)] sm:flex-none'
                    onClick={onOpenImport}
                  >
                    <ArrowDownToLine size={16} /> Import .env
                  </button>
                  <button
                    type='button'
                    className='inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--page-bg)] transition-opacity hover:opacity-90 sm:flex-none'
                    onClick={() => onOpenSecret()}
                  >
                    <Plus size={17} /> Add secret
                  </button>
                </>
              )}
            </div>
          </div>
          <div className='grid grid-cols-2 gap-y-3 rounded-xl border border-[var(--stroke)] bg-[var(--surface)] px-3 py-4 sm:grid-cols-4 sm:items-center sm:gap-0 sm:px-4'>
            <div className='flex min-w-0 items-center gap-3 px-2 sm:border-r sm:border-[var(--stroke)] sm:pr-4'>
              <span className='grid size-9 shrink-0 place-items-center rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--secondary)]'>
                <FolderKanban size={17} />
              </span>
              <span className='min-w-0'>
                <strong className='block font-[Manrope,sans-serif] text-base leading-tight font-bold text-[var(--text-primary)]'>{projectCount.toString().padStart(2, '0')}</strong>
                <small className='mt-1 block text-xs text-[var(--text-muted)]'>Projects</small>
              </span>
            </div>
            <div className='flex min-w-0 items-center gap-3 border-l border-[var(--stroke)] px-3 sm:border-l-0 sm:border-r sm:px-4'>
              <span className='grid size-9 shrink-0 place-items-center rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--secondary)]'>
                <Database size={17} />
              </span>
              <span className='min-w-0'>
                <strong className='block font-[Manrope,sans-serif] text-base leading-tight font-bold text-[var(--text-primary)]'>{environmentCount.toString().padStart(2, '0')}</strong>
                <small className='mt-1 block text-xs text-[var(--text-muted)]'>Environments</small>
              </span>
            </div>
            <div className='flex min-w-0 items-center gap-3 px-2 sm:border-r sm:border-[var(--stroke)] sm:px-4'>
              <span className='grid size-9 shrink-0 place-items-center rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--primary)]'>
                <KeyRound size={17} />
              </span>
              <span className='min-w-0'>
                <strong className='block font-[Manrope,sans-serif] text-base leading-tight font-bold text-[var(--text-primary)]'>{secretCount.toString().padStart(2, '0')}</strong>
                <small className='mt-1 block text-xs text-[var(--text-muted)]'>Secrets stored</small>
              </span>
            </div>
            <div className='col-span-2 flex w-full items-center gap-3 border-t border-[var(--stroke)] px-2 pt-3 text-[var(--primary)] sm:col-span-1 sm:w-auto sm:border-t-0 sm:ml-auto sm:pl-4 sm:pt-0'>
              <Shield size={18} />
              <span className='min-w-0'>
                <strong className='block text-sm font-semibold text-[var(--text-primary)]'>
                  {activeProject.storageMode === 'cloud'
                    ? 'Encrypted storage vault'
                    : activeProject.storageMode === 'hybrid'
                      ? 'Encrypted hybrid vault'
                      : 'Encrypted local vault'}
                </strong>
                <small className='mt-1 block text-xs text-[var(--text-muted)]'>Only you can unlock this vault</small>
              </span>
            </div>
          </div>
          <div className='mt-6 mb-4 flex flex-col-reverse items-end justify-between gap-1 border-b border-[var(--stroke)] sm:mt-8 sm:flex-row sm:items-center sm:gap-3'>
            <div
              className='flex w-full items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
              role='tablist'
              aria-label='Project environments'
            >
              {activeProject.environments.map((environment) => {
                const color = getEnvironmentStyles(environment.name)
                const selected = environment.id === activeEnvironmentId
                return (
                  <button
                    key={environment.id}
                    type='button'
                    role='tab'
                    aria-selected={selected}
                    className={`relative inline-flex min-h-11 shrink-0 appearance-none items-center gap-2 border-0 border-b-2 border-b-transparent bg-transparent px-2 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:shadow-[inset_0_-2px_0_var(--focus-ring)] sm:px-3 sm:text-sm ${selected ? `border-b-current font-semibold text-[var(--text-primary)] ${color.activeTab}` : ''}`}
                    onClick={() => onEnvironmentChange(environment.id)}
                  >
                    <span className={`size-1.5 shrink-0 rounded-full ${color.dot}`} />
                    {environment.name}
                    <span className={`ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1 font-mono text-[10px] ${color.count}`}>
                      {environment.secrets.length}
                    </span>
                  </button>
                )
              })}
              <button
                className='ml-px inline-flex min-h-11 w-9 shrink-0 items-center justify-center gap-1.5 rounded-lg text-xs text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--primary)] sm:ml-2 sm:w-auto sm:px-3 sm:text-sm'
                type='button'
                onClick={onAddEnvironment}
              >
                <Plus size={16} />
                <span className='hidden min-[431px]:inline'>Add environment</span>
              </button>
            </div>
            {activeEnvironment && (
              <div className='flex shrink-0 items-center gap-2 self-end'>
                <span
                  className={`flex shrink-0 items-center gap-1.5 pb-px text-xs ${getEnvironmentStyles(activeEnvironment.name).status}`}
                >
                  <span className={`size-1.5 rounded-full ${getEnvironmentStyles(activeEnvironment.name).statusDot}`} />
                  {activeEnvironment.name === 'Production'
                    ? 'Protected environment'
                    : 'Environment active'}
                </span>
                {canDeleteEnvironment && (
                  <button
                    type='button'
                    className='grid size-10 place-items-center rounded-lg text-[var(--danger)] transition-colors hover:bg-[var(--danger-soft)]'
                    aria-label={`Delete ${activeEnvironment.name} environment`}
                    title='Delete environment'
                    onClick={() => onDeleteEnvironment(activeEnvironment.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            )}
          </div>
          {activeEnvironment?.id === 'production' && (
            <div className='my-3 flex min-h-11 items-center gap-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]'>
              <ShieldAlert size={17} />
              <span>
                <strong>Production environment</strong> — copying or revealing
                secrets asks for confirmation.
              </span>
            </div>
          )}
          {missingByEnvironment.length > 0 && (
            <div className='group relative my-3 flex min-h-11 items-center gap-2 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] px-3 py-2 text-sm text-[var(--tertiary)]'>
              <CircleHelp size={17} />
              <span>
                <strong>Environment drift:</strong>{' '}
                {missingByEnvironment
                  .map(
                    ({ environment, missing }) =>
                      `${missing.length} ${missing.length === 1 ? 'key' : 'keys'} missing from ${environment.name}`,
                  )
                  .join(' · ')}
                .
              </span>
              <span className='invisible absolute top-[calc(100%+4px)] left-4 z-[5] max-w-[min(550px,90vw)] rounded-lg border border-[var(--stroke)] bg-[var(--surface)] px-3 py-2 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[var(--text-primary)] opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100'>
                {missingByEnvironment
                  .map(
                    ({ environment, missing }) =>
                      `${environment.name}: ${missing.join(', ')}`,
                  )
                  .join(' | ')}
              </span>
            </div>
          )}
          <div className='mt-5 mb-4 flex items-end justify-between gap-3 sm:mt-6 sm:items-center'>
            <div>
              <h2 className='flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]'>
                Secrets <span className='inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-[var(--stroke)] bg-[var(--surface-subtle)] px-1.5 font-mono text-xs font-normal text-[var(--text-muted)]'>{activeSecrets.length}</span>
              </h2>
              <p className='mt-1 text-xs text-[var(--text-muted)]'>Encrypted before they’re saved to this device.</p>
            </div>
            <div className='flex gap-2'>
              <button
                type='button'
                className='inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--stroke)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-subtle)] disabled:opacity-50'
                disabled={!activeEnvironment}
                onClick={() => onOpenExport('env')}
              >
                <Terminal size={16} /> Export <ChevronDown size={14} />
              </button>
              <button
                type='button'
                className='hidden min-h-10 items-center gap-1.5 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-raised)] disabled:opacity-50 sm:inline-flex'
                disabled={!activeEnvironment}
                onClick={onOpenImport}
              >
                <FileCode2 size={16} /> Paste .env
              </button>
            </div>
          </div>
          {!activeEnvironment ? (
            <div className='flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--stroke)] bg-[var(--surface)] px-4 py-6 text-center sm:min-h-[285px] sm:px-6 sm:py-8'>
              <div className='relative mb-[5px] grid h-[70px] w-[83px] place-items-center'>
                <div className='z-[1] grid size-12 rotate-[-8deg] place-items-center rounded-2xl border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--primary)] shadow-sm'>
                  <FolderKanban size={24} />
                </div>
                <span className='absolute top-1 right-1 text-sm text-[var(--primary)]'>✦</span>
                <span className='absolute bottom-2 left-1 text-xs text-[var(--secondary)]'>✦</span>
                <span className='absolute inset-y-1 inset-x-0 rotate-[28deg] rounded-full border border-[var(--stroke)]' />
              </div>
              <h2 className='mt-3 mb-2 font-[Manrope,sans-serif] text-lg font-bold text-[var(--text-primary)]'>Start with an environment</h2>
              <p className='max-w-[355px] text-sm leading-relaxed text-[var(--text-muted)]'>
                Choose Development, Staging, Production, or create a custom
                environment. Nothing is added until you choose.
              </p>
              <div className='mt-[17px] flex w-full justify-center gap-2'>
                <button
                  type='button'
                  className='inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--page-bg)] transition-opacity hover:opacity-90'
                  onClick={onAddEnvironment}
                >
                  <Plus size={16} /> Add environment
                </button>
              </div>
            </div>
          ) : activeSecrets.length === 0 ? (
            <div className='flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--stroke)] bg-[var(--surface)] px-4 py-6 text-center sm:min-h-[285px] sm:px-6 sm:py-8'>
              <div className='relative mb-[5px] grid h-[70px] w-[83px] place-items-center'>
                <div className='z-[1] grid size-12 rotate-[-8deg] place-items-center rounded-2xl border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--primary)] shadow-sm'>
                  <KeyRound size={24} />
                </div>
                <span className='absolute top-1 right-1 text-sm text-[var(--primary)]'>✦</span>
                <span className='absolute bottom-2 left-1 text-xs text-[var(--secondary)]'>✦</span>
                <span className='absolute inset-y-1 inset-x-0 rotate-[28deg] rounded-full border border-[var(--stroke)]' />
              </div>
              <h2 className='mt-3 mb-2 font-[Manrope,sans-serif] text-lg font-bold text-[var(--text-primary)]'>Your environment is ready</h2>
              <p className='max-w-[355px] text-sm leading-relaxed text-[var(--text-muted)]'>
                Add an API key, database URL, or test login. It will be encrypted
                before it leaves memory.
              </p>
              <div className='mt-[17px] flex w-full justify-center gap-2'>
                <button
                  type='button'
                  className='inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--page-bg)] transition-opacity hover:opacity-90'
                  onClick={() => onOpenSecret()}
                >
                  <Plus size={16} /> Add your first secret
                </button>
                <button
                  type='button'
                  className='inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] px-4 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-raised)]'
                  onClick={onOpenImport}
                >
                  <FileCode2 size={16} /> Import .env file
                </button>
              </div>
              <span className='mt-5 inline-flex items-center gap-2 text-xs text-[var(--text-muted)]'>
                <LockKeyhole size={13} /> Private to this device · encrypted at
                rest
              </span>
            </div>
          ) : (
            <SecretList
              secrets={activeSecrets}
              visibleSecrets={visibleSecrets}
              onToggleReveal={onToggleReveal}
              onCopySecret={onCopySecret}
              onCopyUsername={onCopyUsername}
              onEdit={onEditSecret}
              onRemove={onRemoveSecret}
            />
          )}
          <div className='mt-5 flex flex-col justify-between gap-2 text-xs text-[var(--text-muted)] sm:flex-row sm:gap-3'>
            <span>
              <span className='inline-flex items-center gap-1.5 text-[var(--primary)]'><LockKeyhole size={15} /> Your vault is encrypted and saved on
              this device
              </span>
            </span>
            <span>Last saved just now</span>
          </div>
        </>
      ) : (
        <div className='flex min-h-[calc(100dvh-160px)] flex-col items-center justify-center px-[15px] text-center'>
          <div className='mb-5 grid size-14 place-items-center rounded-2xl border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--primary)]'>
            <FolderKanban size={25} />
          </div>
          <p className='mb-2 text-xs font-semibold tracking-[0.12em] text-[var(--primary)]'>LET’S GET YOU SET UP</p>
          <h1 className='font-[Manrope,sans-serif] text-2xl leading-tight font-bold tracking-tight text-[var(--text-primary)]'>
            {canCreateProjects
              ? 'Create your first project'
              : 'No projects have been shared with you yet'}
          </h1>
          <p className='mt-2 mb-5 max-w-[385px] text-sm leading-relaxed text-[var(--text-muted)]'>
            {canCreateProjects
              ? 'Projects keep development, staging, and production secrets organized in one encrypted place.'
              : 'A workspace administrator can invite you to a project. Your assigned role lets you work in that project without creating new ones.'}
          </p>
          <button
            type='button'
            className='inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--page-bg)] transition-opacity hover:opacity-90 disabled:opacity-50'
            disabled={!canCreateProjects}
            onClick={onOpenProject}
          >
            <Plus size={17} /> Create a project
          </button>
          <div className='mt-8 flex flex-wrap justify-center gap-3 border-t border-[var(--stroke)] pt-4 text-xs text-[var(--text-muted)] sm:gap-4'>
            <span className='inline-flex items-center gap-1.5'>
              <LockKeyhole size={15} /> Encrypted on this device
            </span>
            <span className='inline-flex items-center gap-1.5'>
              <FileCode2 size={15} /> Import your .env file
            </span>
            <span className='inline-flex items-center gap-1.5'>
              <WandSparkles size={15} /> Generate secure keys
            </span>
          </div>
        </div>
      )}
    </section>
  )
}
