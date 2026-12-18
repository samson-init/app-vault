import { ArrowUpRight, Copy, Eye, EyeOff, KeyRound, Pencil, Trash2, Users } from 'lucide-react'
import type { VaultSecret } from './vault'
import { getDaysRemaining } from './vault.utils'

interface SecretListProps {
  secrets: VaultSecret[]
  visibleSecrets: Set<string>
  onToggleReveal: (id: string, revealed: boolean) => void
  onCopySecret: (secret: VaultSecret) => void
  onCopyUsername: (username: string, secretName: string) => void
  onEdit: (secret: VaultSecret) => void
  onRemove: (secretId: string) => void
}

export default function SecretList({
  secrets,
  visibleSecrets,
  onToggleReveal,
  onCopySecret,
  onCopyUsername,
  onEdit,
  onRemove,
}: SecretListProps) {
  return (
    <div className='grid gap-2'>
      {secrets.map((secret) => {
        const visible = visibleSecrets.has(secret.id)
        const daysRemaining = secret.expiresAt ? getDaysRemaining(secret.expiresAt) : null
        return (
          <article
            className='rounded-xl border border-[var(--stroke)] bg-[var(--surface)] px-3 py-3 transition-colors hover:bg-[var(--surface-raised)] sm:px-4 sm:py-4'
            key={secret.id}
          >
            <div className='flex min-h-[37px] flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-2.5'>
              <span className={`grid size-9 shrink-0 place-items-center rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] ${secret.kind === 'account' ? 'text-[var(--secondary)]' : 'text-[var(--primary)]'}`}>
                {secret.kind === 'account' ? <Users size={17} /> : <KeyRound size={17} />}
              </span>
              <div className='flex min-w-[calc(100%-44px)] flex-1 flex-col gap-1 sm:min-w-[152px]'>
                <strong className='overflow-hidden text-ellipsis whitespace-nowrap font-mono text-sm font-medium text-[var(--text-primary)]'>{secret.name}</strong>
                <span className='text-xs text-[var(--text-muted)]'>{secret.kind === 'account' ? 'Test account' : 'Environment variable'}</span>
              </div>
              {secret.kind === 'account' && secret.username && (
                <div className='ml-[38px] flex min-w-0 flex-col gap-1 text-sm text-[var(--text-primary)] sm:ml-0 sm:min-w-[135px]'>
                  <small className='text-[10px] font-medium tracking-wide text-[var(--text-muted)]'>USERNAME</small>
                  <span className='flex items-center gap-[3px]'>
                    <span className='truncate'>{secret.username}</span>
                    <button
                      type='button'
                      className='grid size-8 shrink-0 place-items-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                      aria-label={`Copy username for ${secret.name}`}
                      onClick={() => onCopyUsername(secret.username ?? '', secret.name)}
                    >
                      <Copy size={12} />
                    </button>
                  </span>
                </div>
              )}
              {secret.kind === 'account' && secret.loginUrl && (
                <a className='ml-auto inline-flex max-w-[min(45%,180px)] items-center gap-1 overflow-hidden text-ellipsis whitespace-nowrap text-xs text-[var(--secondary)] hover:underline sm:ml-0 sm:max-w-[210px]' href={secret.loginUrl} target='_blank' rel='noreferrer'>
                  {secret.loginUrl}
                  <ArrowUpRight size={12} />
                </a>
              )}
              {daysRemaining !== null && (
                <span className={`ml-auto whitespace-nowrap rounded-full border border-[var(--stroke)] px-3 py-1 text-xs font-medium ${daysRemaining <= 0 ? 'bg-[var(--danger-soft)] text-[var(--danger)]' : daysRemaining <= 7 ? 'bg-[var(--surface-subtle)] text-[var(--tertiary)]' : 'bg-[var(--surface-subtle)] text-[var(--primary)]'}`}>
                  {daysRemaining <= 0 ? 'Expired' : `Expires in ${daysRemaining}d`}
                </span>
              )}
            </div>
            <div className='mt-3 flex items-center gap-1 border-t border-[var(--stroke)] pt-3 sm:ml-12 sm:gap-3'>
              <code className='min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap font-mono text-xs text-[var(--text-muted)]'>
                {visible ? secret.value : '••••••••••••••••••••••••••••••••'}
              </code>
              <span className='flex items-center gap-px sm:gap-[3px]'>
                <button
                  type='button'
                  className='grid size-9 shrink-0 place-items-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                  aria-label={visible ? 'Hide secret' : 'Reveal secret'}
                  onClick={() => onToggleReveal(secret.id, visible)}
                >
                  {visible ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
                <button
                  type='button'
                  className='flex size-9 shrink-0 items-center justify-center gap-1 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] px-0 text-[var(--primary)] transition-colors hover:bg-[var(--surface-raised)] sm:w-auto sm:min-w-[72px] sm:px-3'
                  aria-label={`Copy ${secret.name}`}
                  onClick={() => onCopySecret(secret)}
                >
                  <Copy size={15} />
                  <span className='hidden text-xs font-medium sm:inline'>Copy</span>
                </button>
                <button
                  type='button'
                  className='hidden size-9 shrink-0 place-items-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--primary)] sm:grid'
                  aria-label={`Edit ${secret.name}`}
                  onClick={() => onEdit(secret)}
                >
                  <Pencil size={14} />
                </button>
                <button
                  type='button'
                  className='hidden size-9 shrink-0 place-items-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] sm:grid'
                  aria-label={`Delete ${secret.name}`}
                  onClick={() => onRemove(secret.id)}
                >
                  <Trash2 size={15} />
                </button>
              </span>
            </div>
            {secret.notes && <p className='mt-2 text-sm leading-relaxed text-[var(--text-muted)] sm:ml-12'>{secret.notes}</p>}
          </article>
        )
      })}
    </div>
  )
}
