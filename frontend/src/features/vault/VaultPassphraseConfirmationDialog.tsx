import type { FormEvent } from 'react'
import { ArrowRight, KeyRound, ShieldAlert, X } from 'lucide-react'

interface VaultPassphraseConfirmationDialogProps {
  open: boolean
  purpose: string
  passphrase: string
  busy: boolean
  error: string
  onPassphraseChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onCancel: () => void
}

export default function VaultPassphraseConfirmationDialog(
  props: VaultPassphraseConfirmationDialogProps,
) {
  if (!props.open) return null

  return (
    <div
      className='fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-md'
      role='presentation'
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !props.busy) {
          props.onCancel()
        }
      }}
    >
      <section
        className='w-full max-w-[450px] rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] p-5 shadow-2xl sm:p-6'
        role='dialog'
        aria-modal='true'
        aria-labelledby='vault-confirmation-title'
      >
        <div className='mb-4 flex items-start justify-between gap-4'>
          <div className='grid size-10 place-items-center rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--primary)]'>
            <KeyRound size={19} />
          </div>
          <button
            type='button'
            className='grid size-10 shrink-0 place-items-center rounded-lg border border-[var(--stroke)] text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] disabled:opacity-50'
            aria-label='Cancel passphrase confirmation'
            onClick={props.onCancel}
            disabled={props.busy}
          >
            <X size={18} />
          </button>
        </div>
        <p className='mb-2 text-xs font-semibold tracking-[0.12em] text-[var(--primary)]'>LOCAL SECURITY CHECK</p>
        <h2 className='text-xl font-semibold text-[var(--text-primary)]' id='vault-confirmation-title'>Confirm your vault passphrase</h2>
        <p className='mt-2 mb-5 text-sm leading-relaxed text-[var(--text-muted)]'>
          Enter your passphrase to {props.purpose}. It is checked on this device
          and is never sent to the server.
        </p>
        <form className='grid gap-3' onSubmit={props.onSubmit}>
          <label className='grid gap-1.5 text-sm font-medium text-[var(--text-primary)]' htmlFor='vault-confirmation-passphrase'>Vault passphrase</label>
          <input
            id='vault-confirmation-passphrase'
            type='password'
            autoComplete='current-password'
            autoFocus
            required
            value={props.passphrase}
            onChange={(event) => props.onPassphraseChange(event.target.value)}
            placeholder='Enter your private passphrase'
            className='min-h-11 rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20'
          />
          {props.error && (
            <div className='flex items-start gap-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2.5 text-sm text-[var(--danger)]' role='alert'>
              <ShieldAlert size={16} />
              {props.error}
            </div>
          )}
          <div className='mt-2 flex justify-end gap-2 border-t border-[var(--stroke)] pt-4'>
            <button
              type='button'
              className='min-h-11 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] px-4 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-raised)] disabled:opacity-50'
              onClick={props.onCancel}
              disabled={props.busy}
            >
              Cancel
            </button>
            <button
              type='submit'
              className='inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--page-bg)] transition-opacity hover:opacity-90 disabled:opacity-50'
              disabled={props.busy}
            >
              {props.busy ? 'Checking…' : 'Confirm and save'}
              {!props.busy && <ArrowRight size={16} />}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
