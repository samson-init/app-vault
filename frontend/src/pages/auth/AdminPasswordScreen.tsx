import type { FormEvent } from 'react';
import { Eye, EyeOff, Shield, ShieldAlert } from 'lucide-react';

interface AdminPasswordScreenProps {
  busy: boolean;
  error: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  showCurrentPassword: boolean;
  showNewPassword: boolean;
  showConfirmPassword: boolean;
  onCurrentPasswordChange: (value: string) => void;
  onNewPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onToggleCurrentPassword: () => void;
  onToggleNewPassword: () => void;
  onToggleConfirmPassword: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onSignOut: () => void;
}

export default function AdminPasswordScreen(props: AdminPasswordScreenProps) {
  return (
    <main className='grid min-h-dvh place-items-center bg-[var(--page-bg)] p-4 sm:p-6'>
      <section className='w-full max-w-[430px] rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] p-5 shadow-[0_24px_70px_#0002] sm:p-8'>
        <div className='mb-5 grid size-12 place-items-center rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--primary)]'>
          <Shield size={23} />
        </div>
        <p className='mb-2 text-xs font-semibold tracking-[0.12em] text-[var(--primary)]'>
          SYSTEM ADMINISTRATOR
        </p>
        <h1 className='font-[Manrope,sans-serif] text-2xl font-bold tracking-tight text-[var(--text-primary)]'>
          Secure your administrator account
        </h1>
        <p className='mt-2 mb-5 text-sm leading-relaxed text-[var(--text-muted)]'>
          Change the temporary password before accessing privileged system
          controls.
        </p>
        <form className='flex flex-col items-stretch' onSubmit={props.onSubmit}>
          <p className='mb-3 flex items-start gap-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] p-3 text-sm leading-relaxed text-[var(--danger)]'>
            <ShieldAlert size={15} />
            Change the temporary password before continuing.
          </p>

          <label
            className='mb-2 text-sm font-medium text-[var(--text-primary)]'
            htmlFor='admin-current-password'
          >
            Current password
          </label>
          <div className='relative mb-3.5'>
            <input
              className='mb-0 min-h-11 w-full rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] py-0 pr-12 pl-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20'
              id='admin-current-password'
              type={props.showCurrentPassword ? 'text' : 'password'}
              autoComplete='current-password'
              required
              value={props.currentPassword}
              onChange={(event) =>
                props.onCurrentPasswordChange(event.target.value)
              }
            />
            <button
              type='button'
              className='absolute top-1 right-1 grid size-9 place-items-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
              aria-label='Toggle current password'
              onClick={props.onToggleCurrentPassword}
            >
              {props.showCurrentPassword ? (
                <EyeOff size={16} />
              ) : (
                <Eye size={16} />
              )}
            </button>
          </div>

          <label
            className='mb-2 text-sm font-medium text-[var(--text-primary)]'
            htmlFor='admin-new-password'
          >
            New password
          </label>
          <div className='relative mb-3.5'>
            <input
              className='mb-0 min-h-11 w-full rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] py-0 pr-12 pl-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20'
              id='admin-new-password'
              type={props.showNewPassword ? 'text' : 'password'}
              autoComplete='new-password'
              minLength={12}
              required
              value={props.newPassword}
              onChange={(event) =>
                props.onNewPasswordChange(event.target.value)
              }
            />
            <button
              type='button'
              className='absolute top-1 right-1 grid size-9 place-items-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
              aria-label='Toggle new password'
              onClick={props.onToggleNewPassword}
            >
              {props.showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          <label
            className='mb-2 text-sm font-medium text-[var(--text-primary)]'
            htmlFor='admin-confirm-password'
          >
            Confirm new password
          </label>
          <div className='relative mb-3.5'>
            <input
              className='mb-0 min-h-11 w-full rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] py-0 pr-12 pl-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20'
              id='admin-confirm-password'
              type={props.showConfirmPassword ? 'text' : 'password'}
              autoComplete='new-password'
              minLength={12}
              required
              value={props.confirmPassword}
              onChange={(event) =>
                props.onConfirmPasswordChange(event.target.value)
              }
            />
            <button
              type='button'
              className='absolute top-1 right-1 grid size-9 place-items-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
              aria-label='Toggle confirmation password'
              onClick={props.onToggleConfirmPassword}
            >
              {props.showConfirmPassword ? (
                <EyeOff size={16} />
              ) : (
                <Eye size={16} />
              )}
            </button>
          </div>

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
              'Update password'
            )}
          </button>
        </form>
        <button
          type='button'
          className='mx-auto mt-4 min-h-10 rounded-lg px-4 text-sm font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
          onClick={props.onSignOut}
        >
          Sign out
        </button>
      </section>
    </main>
  );
}
