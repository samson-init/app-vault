import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'

interface PasswordRecoveryScreenProps {
  mode: 'request' | 'reset'
  onSignIn: () => void
  onRequestNewLink: () => void
  onRequestReset?: (email: string) => Promise<void>
  onResetPassword?: (token: string, password: string) => Promise<void>
}

function getResetToken(): string {
  const fragment = new URLSearchParams(window.location.hash.slice(1))
  const query = new URLSearchParams(window.location.search)
  return fragment.get('token') ?? query.get('token') ?? ''
}

export default function PasswordRecoveryScreen({
  mode,
  onSignIn,
  onRequestNewLink,
  onRequestReset,
  onResetPassword,
}: PasswordRecoveryScreenProps) {
  const [email, setEmail] = useState('')
  const [token] = useState(getResetToken)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [requestSent, setRequestSent] = useState(false)
  const [passwordReset, setPasswordReset] = useState(false)

  useEffect(() => {
    if (window.location.search || window.location.hash) {
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname,
      )
    }
  }, [])

  const requestReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!onRequestReset) return
    setBusy(true)
    setError('')
    try {
      await onRequestReset(email.trim())
      setRequestSent(true)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not request password reset instructions.',
      )
    } finally {
      setBusy(false)
    }
  }

  const resetPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!onResetPassword) return
    if (!token) {
      setError('This reset link is invalid or has expired. Request a new one.')
      return
    }
    if (password.length < 12) {
      setError('Use at least 12 characters for your new account password.')
      return
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await onResetPassword(token, password)
      setPasswordReset(true)
      setPassword('')
      setConfirmPassword('')
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not reset your account password.',
      )
    } finally {
      setBusy(false)
    }
  }

  const integrationReady =
    mode === 'request' ? Boolean(onRequestReset) : Boolean(onResetPassword)
  const title =
    mode === 'request'
      ? requestSent
        ? 'Check your inbox'
        : 'Reset your account password'
      : passwordReset
        ? 'Password updated'
        : 'Choose a new password'
  const description =
    mode === 'request'
      ? requestSent
        ? 'If an account exists for that address, password reset instructions have been sent.'
        : 'Enter the email address on your account. We’ll send a one-time reset link if an account matches.'
      : passwordReset
        ? 'Your account password has been changed. Sign in with your new password.'
        : 'Choose a new account password. This does not change or recover your separate vault passphrase.'

  return (
    <main className='relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[var(--page-bg)] px-4 py-6 sm:px-6'>
      <div className='pointer-events-none absolute -top-36 -right-32 size-[28rem] rounded-full bg-[var(--primary)] opacity-10 blur-3xl' />
      <div className='pointer-events-none absolute -bottom-40 -left-36 size-[30rem] rounded-full bg-[var(--secondary)] opacity-[.08] blur-3xl' />

      <section className='relative z-10 w-full max-w-[440px] rounded-[22px] border border-[var(--stroke)] bg-[var(--surface)] p-5 shadow-[0_24px_70px_#0002] sm:p-8'>
        <div className='mb-5 grid size-12 place-items-center rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--primary)]'>
          {mode === 'request' ? <Mail size={23} /> : <KeyRound size={23} />}
        </div>
        <p className='mb-2 text-xs font-semibold tracking-[0.12em] text-[var(--primary)]'>
          ACCOUNT RECOVERY
        </p>
        <h1 className='font-[Manrope,sans-serif] text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl'>
          {title}
        </h1>
        <p className='mt-2 mb-5 text-sm leading-relaxed text-[var(--text-muted)]'>
          {description}
        </p>

        {!integrationReady && (
          <div
            className='mb-4 flex items-start gap-2 rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] px-3 py-2.5 text-xs leading-relaxed text-[var(--text-muted)]'
            role='status'
          >
            <ShieldAlert className='mt-0.5 shrink-0 text-[var(--tertiary)]' size={16} />
            The recovery UI is ready, but the backend API is not connected yet.
            No email will be sent and no password will be changed.
          </div>
        )}

        {mode === 'request' && !requestSent && (
          <form className='grid gap-3' onSubmit={(event) => void requestReset(event)}>
            <label
              className='text-sm font-medium text-[var(--text-primary)]'
              htmlFor='recovery-email'
            >
              Email address
            </label>
            <div className='flex min-h-11 items-center gap-2.5 rounded-xl border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 focus-within:border-[var(--focus-ring)] focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/20'>
              <Mail className='shrink-0 text-[var(--text-muted)]' size={17} aria-hidden='true' />
              <input
                id='recovery-email'
                className='min-w-0 flex-1 border-0 bg-transparent py-2 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]'
                type='email'
                autoComplete='email'
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder='you@example.com'
              />
            </div>
            {error && <ErrorMessage message={error} />}
            <button
              className='mt-1 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--page-bg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'
              type='submit'
              disabled={busy || !integrationReady}
            >
              {busy ? 'Sending…' : 'Send reset link'}
              {!busy && <ArrowRight size={17} />}
            </button>
          </form>
        )}

        {mode === 'request' && requestSent && (
          <div className='grid gap-3'>
            <p
              className='flex items-start gap-2 rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] p-3 text-sm leading-relaxed text-[var(--text-primary)]'
              role='status'
            >
              <CheckCircle2 className='mt-0.5 shrink-0 text-[var(--primary)]' size={18} />
              If an account exists for that address, a reset link has been sent.
              Check your inbox and spam folder.
            </p>
            <button
              className='min-h-11 rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] px-4 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-raised)]'
              type='button'
              onClick={() => setRequestSent(false)}
            >
              Try another email
            </button>
          </div>
        )}

        {mode === 'reset' && !passwordReset && (
          token ? (
            <form className='grid gap-3' onSubmit={(event) => void resetPassword(event)}>
              <PasswordField
                id='new-account-password'
                label='New account password'
                value={password}
                visible={showPassword}
                onChange={setPassword}
                onToggle={() => setShowPassword((visible) => !visible)}
              />
              <PasswordField
                id='confirm-account-password'
                label='Confirm new password'
                value={confirmPassword}
                visible={showConfirmPassword}
                onChange={setConfirmPassword}
                onToggle={() => setShowConfirmPassword((visible) => !visible)}
              />
              <p className='text-xs leading-relaxed text-[var(--text-muted)]'>
                Use at least 12 characters. Your vault passphrase is separate
                and will not be changed.
              </p>
              {error && <ErrorMessage message={error} />}
              <button
                className='mt-1 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--page-bg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'
                type='submit'
                disabled={busy || !integrationReady}
              >
                {busy ? 'Updating password…' : 'Update password'}
                {!busy && <ArrowRight size={17} />}
              </button>
            </form>
          ) : (
            <div className='grid gap-3'>
              <p className='flex items-start gap-2 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] p-3 text-sm leading-relaxed text-[var(--danger)]' role='alert'>
                <ShieldAlert className='mt-0.5 shrink-0' size={17} />
                This reset link is missing or invalid. Request a new link to
                continue.
              </p>
              <button
                className='min-h-11 rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] px-4 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-raised)]'
                type='button'
                onClick={onRequestNewLink}
              >
                Request a new reset link
              </button>
            </div>
          )
        )}

        {mode === 'reset' && passwordReset && (
          <div className='grid gap-3'>
            <p className='flex items-start gap-2 rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] p-3 text-sm leading-relaxed text-[var(--text-primary)]' role='status'>
              <ShieldCheck className='mt-0.5 shrink-0 text-[var(--primary)]' size={18} />
              Your password was updated. You can now sign in with the new
              password.
            </p>
            <button
              className='inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--page-bg)] transition-opacity hover:opacity-90'
              type='button'
              onClick={onSignIn}
            >
              Continue to sign in <ArrowRight size={17} />
            </button>
          </div>
        )}

        <button
          className='mx-auto mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
          type='button'
          onClick={onSignIn}
        >
          <ArrowLeft size={16} /> Back to sign in
        </button>
      </section>
      <p className='relative z-10 mt-4 flex items-center gap-2 text-center text-xs text-[var(--text-muted)]'>
        <ShieldCheck size={14} />
        Password reset does not decrypt or change your vault passphrase.
      </p>
    </main>
  )
}

interface PasswordFieldProps {
  id: string
  label: string
  value: string
  visible: boolean
  onChange: (value: string) => void
  onToggle: () => void
}

function PasswordField({
  id,
  label,
  value,
  visible,
  onChange,
  onToggle,
}: PasswordFieldProps) {
  return (
    <>
      <label className='text-sm font-medium text-[var(--text-primary)]' htmlFor={id}>
        {label}
      </label>
      <div className='relative'>
        <input
          id={id}
          className='min-h-11 w-full rounded-xl border border-[var(--stroke)] bg-[var(--surface-raised)] py-0 pr-12 pl-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20'
          type={visible ? 'text' : 'password'}
          autoComplete='new-password'
          minLength={12}
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          className='absolute top-1 right-1 grid size-9 place-items-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
          type='button'
          aria-label={`Toggle ${label.toLowerCase()}`}
          onClick={onToggle}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </>
  )
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <div
      className='flex items-start gap-2 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2.5 text-sm leading-relaxed text-[var(--danger)]'
      role='alert'
    >
      <ShieldAlert className='mt-0.5 shrink-0' size={16} />
      {message}
    </div>
  )
}
