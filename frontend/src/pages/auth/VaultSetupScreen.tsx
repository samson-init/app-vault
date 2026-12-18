import type { FormEvent } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Shield,
  ShieldAlert,
} from 'lucide-react';

interface VaultSetupScreenProps {
  passphrase: string;
  confirmPassphrase: string;
  showPassphrase: boolean;
  showConfirmPassphrase: boolean;
  busy: boolean;
  error: string;
  onPassphraseChange: (value: string) => void;
  onConfirmPassphraseChange: (value: string) => void;
  onTogglePassphrase: () => void;
  onToggleConfirmPassphrase: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onNavigateLanding: () => void;
  onSignOut: () => void;
}

export default function VaultSetupScreen(props: VaultSetupScreenProps) {
  return (
    <main className='relative flex min-h-dvh flex-col items-center overflow-hidden bg-[var(--page-bg)] px-4 pt-5 pb-4 sm:px-6 sm:pt-6 sm:pb-5'>
      <div className='pointer-events-none absolute top-[18%] left-[9%] size-[360px] rounded-full bg-[var(--primary)] opacity-[.08] blur-[70px]' />
      <div className='pointer-events-none absolute right-[10%] bottom-[10%] size-[360px] rounded-full bg-[var(--secondary)] opacity-[.06] blur-[70px]' />
      <div className='relative z-[1] flex w-full max-w-[1080px] items-center justify-between'>
        <a
          className='flex items-center gap-2.5 font-[Manrope,sans-serif] text-[19px] font-extrabold tracking-[-1px] text-[var(--text-primary)] no-underline'
          href='/'
          aria-label='DevVault home'
          onClick={(event) => {
            event.preventDefault();
            props.onNavigateLanding();
          }}
        >
          <span className='grid size-9 place-items-center rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--primary)]'>
            <img
              className='size-full rounded-[inherit] object-cover'
              src='/app-icon.svg'
              alt=''
            />
          </span>
          <span>
            devvault<span className='text-[var(--primary)]'>.</span>
          </span>
        </a>
        <span className='inline-flex items-center gap-2 rounded-full border border-[var(--stroke)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text-muted)]'>
          <span className='size-1.5 rounded-full bg-[var(--primary)]' /> Private
          vault setup
        </span>
      </div>
      <section className='relative z-10 my-auto w-full max-w-[480px] rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] p-5 shadow-[0_24px_70px_#0002] sm:p-8'>
        <div className='mb-5 grid size-12 place-items-center rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--primary)]'>
          <LockKeyhole size={23} />
        </div>
        <p className='mb-2 text-xs font-semibold tracking-[0.12em] text-[var(--primary)]'>
          YOUR ENCRYPTION KEY
        </p>
        <h1 className='font-[Manrope,sans-serif] text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl'>
          Protect your vault
        </h1>
        <p className='mt-2 mb-6 text-sm leading-relaxed text-[var(--text-muted)]'>
          Set a private vault passphrase separate from your account password. It
          stays yours and is never shared with workspace members.
        </p>
        <form onSubmit={props.onSubmit} className='flex flex-col items-stretch'>
          <label
            className='mb-2 text-sm font-medium text-[var(--text-primary)]'
            htmlFor='vault-passphrase'
          >
            Vault passphrase
          </label>
          <div className='relative mb-3.5'>
            <input
              className='mb-0 min-h-12 w-full rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] py-0 pr-12 pl-3 text-base text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20'
              id='vault-passphrase'
              type={props.showPassphrase ? 'text' : 'password'}
              autoComplete='new-password'
              minLength={12}
              required
              value={props.passphrase}
              onChange={(event) => props.onPassphraseChange(event.target.value)}
              placeholder='At least 12 characters'
            />
            <button
              type='button'
              className='absolute top-1.5 right-1.5 grid size-9 place-items-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
              aria-label='Toggle vault passphrase'
              onClick={props.onTogglePassphrase}
            >
              {props.showPassphrase ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <label
            className='mb-2 text-sm font-medium text-[var(--text-primary)]'
            htmlFor='confirm-passphrase'
          >
            Confirm vault passphrase
          </label>
          <div className='relative mb-3.5'>
            <input
              className='mb-0 min-h-12 w-full rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] py-0 pr-12 pl-3 text-base text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20'
              id='confirm-passphrase'
              type={props.showConfirmPassphrase ? 'text' : 'password'}
              autoComplete='new-password'
              required
              value={props.confirmPassphrase}
              onChange={(event) =>
                props.onConfirmPassphraseChange(event.target.value)
              }
              placeholder='Re-enter your vault passphrase'
            />
            <button
              type='button'
              className='absolute top-1.5 right-1.5 grid size-9 place-items-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
              aria-label='Toggle confirmation passphrase'
              onClick={props.onToggleConfirmPassphrase}
            >
              {props.showConfirmPassphrase ? (
                <EyeOff size={16} />
              ) : (
                <Eye size={16} />
              )}
            </button>
          </div>
          <p className='mt-3 mb-4 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] p-3 text-sm leading-relaxed text-[var(--text-muted)]'>
            A forgotten passphrase cannot be recovered. An account-password
            verified reset can only discard the old encrypted vault and start
            over.
          </p>
          {props.error && (
            <div
              role='alert'
              className='mb-3 flex items-start gap-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2.5 text-sm leading-relaxed text-[var(--danger)]'
            >
              <ShieldAlert className='shrink-0' size={16} />
              {props.error}
            </div>
          )}
          <button
            type='submit'
            className='mt-1 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--page-bg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'
            disabled={props.busy}
          >
            {props.busy ? (
              <span className='size-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
            ) : (
              <>
                Create encrypted vault <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>
        <div className='mt-4 flex w-full max-w-130 items-start gap-3 rounded-xl border border-(--stroke) bg-(--surface) p-4 text-sm leading-relaxed text-(--text-muted)'>
          <Shield className='mt-0.5 shrink-0' size={16} />
          <span>
            <strong className='font-semibold text-[var(--text-primary)]'>
              Encrypted on your device
            </strong>
            <br />
            AES-256-GCM · PBKDF2 key derivation · PostgreSQL stores ciphertext
            only
          </span>
        </div>
        <button
          type='button'
          className='mx-auto mt-3 min-h-10 rounded-lg px-4 text-sm font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
          onClick={props.onSignOut}
        >
          Sign out
        </button>
      </section>
    </main>
  );
}
