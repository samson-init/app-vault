import { ArrowUpRight, Copy, KeyRound, Search } from 'lucide-react'
import type { VaultEnvironment, VaultProject, VaultSecret } from '../vault/vault'

export interface SearchResult {
  project: VaultProject
  environment: VaultEnvironment
  secret: VaultSecret
}

interface CommandPaletteProps {
  open: boolean
  query: string
  results: SearchResult[]
  onQueryChange: (query: string) => void
  onClose: () => void
  onSelect: (result: SearchResult) => void
}

export default function CommandPalette({
  open,
  query,
  results,
  onQueryChange,
  onClose,
  onSelect,
}: CommandPaletteProps) {
  if (!open) return null

  return (
    <div
      className='fixed inset-0 z-[30] flex items-start justify-center bg-black/60 px-3 pt-[72px] pb-4 backdrop-blur-md min-[431px]:px-5 min-[431px]:pt-[min(17vh,150px)]'
      role='presentation'
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className='w-full max-w-[540px] overflow-hidden rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] shadow-2xl' role='dialog' aria-modal='true' aria-label='Quick search'>
        <div className='flex min-h-14 items-center gap-3 border-b border-[var(--stroke)] px-4 text-[var(--primary)]'>
          <Search className='shrink-0' size={19} />
          <input
            className='min-w-0 flex-1 border-0 bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]'
            autoFocus
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder='Search projects, secrets, environments…'
          />
          <kbd className='inline-flex min-w-8 items-center justify-center rounded border border-[var(--stroke)] bg-[var(--surface-subtle)] px-2 py-1 font-mono text-xs text-[var(--text-muted)]'>ESC</kbd>
        </div>
        <div className='min-h-[75px] max-h-[355px] overflow-y-auto p-2'>
          {!query.trim() ? (
            <p className='m-0 px-3 py-6 text-center text-sm text-[var(--text-muted)]'>Search across every project. Choose a secret to copy it.</p>
          ) : results.length === 0 ? (
            <p className='m-0 px-3 py-6 text-center text-sm text-[var(--text-muted)]'>No matching secrets found.</p>
          ) : results.map((result) => (
            <button key={result.secret.id} type='button' className='flex min-h-12 w-full items-center gap-3 rounded-xl border border-transparent p-3 text-left text-[var(--text-muted)] transition-colors hover:border-[var(--stroke)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]' onClick={() => onSelect(result)}>
              <span className='grid size-9 shrink-0 place-items-center rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--primary)]'><KeyRound size={16} /></span>
              <span className='flex min-w-0 flex-1 flex-col gap-1'>
                <strong className='overflow-hidden text-ellipsis whitespace-nowrap font-mono text-sm font-medium text-[var(--text-primary)]'>{result.secret.name}</strong>
                <small className='text-xs text-[var(--text-muted)]'>{result.project.name} <span className='px-1 text-[var(--text-muted)]'>·</span> {result.environment.name}</small>
              </span>
              <Copy size={15} />
            </button>
          ))}
        </div>
        <div className='flex min-h-10 items-center justify-between border-t border-[var(--stroke)] px-3 text-xs text-[var(--text-muted)] max-[430px]:px-2'>
          <span className='inline-flex items-center gap-1.5'><ArrowUpRight className='text-[var(--primary)]' size={14} /> Select a secret to copy</span>
          <span>Quick search <kbd className='inline-flex min-w-8 items-center justify-center rounded border border-[var(--stroke)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]'>⌘ K</kbd></span>
        </div>
      </section>
    </div>
  )
}
