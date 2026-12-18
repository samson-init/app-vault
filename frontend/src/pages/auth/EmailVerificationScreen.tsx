import type { FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  CircleCheck,
  LockKeyhole,
  Mail,
  RefreshCw,
  ShieldAlert,
  Zap,
} from 'lucide-react';

interface EmailVerificationScreenProps {
  email: string;
  token: string;
  verified: boolean;
  emailSent: boolean;
  busy: boolean;
  error: string;
  onEmailChange: (email: string) => void;
  onVerify: (event: FormEvent<HTMLFormElement>) => void;
  onResend: (event: FormEvent<HTMLFormElement>) => void;
  onSignIn: () => void;
}

export default function EmailVerificationScreen(
  props: EmailVerificationScreenProps,
) {
  return (
    <main className='relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[var(--page-bg)] px-4 py-3 sm:px-6 sm:py-4'>
      <div className='pointer-events-none absolute -top-36 -right-32 size-[28rem] rounded-full bg-[var(--primary)] opacity-10 blur-3xl' />
      <div className='pointer-events-none absolute -bottom-40 -left-36 size-[30rem] rounded-full bg-[var(--secondary)] opacity-[.08] blur-3xl' />

      <section className='relative z-10 w-full max-w-[430px] rounded-[22px] border border-(--stroke) bg-(--surface) px-5 py-5 shadow-[0_24px_70px_#0002] sm:px-7 sm:py-6'>
        <div
          className='relative mx-auto mb-2 flex h-20 w-36 items-center justify-center'
          aria-hidden='true'
        >
          <div className='absolute top-1 left-1/2 size-20 -translate-x-1/2 rounded-full bg-[var(--primary)] opacity-10' />
          <div className='absolute bottom-1 left-3 h-2.5 w-28 rounded-full bg-[var(--primary)] opacity-10 blur-sm' />
          <Mail
            className='relative -rotate-6 text-[var(--primary)]'
            size={70}
            strokeWidth={1.5}
          />
          <span className='absolute right-5 bottom-1 grid size-9 place-items-center rounded-full bg-[var(--primary)] text-[var(--page-bg)] shadow-lg'>
            {props.verified ? <Check size={20} /> : <CircleCheck size={21} />}
          </span>
          <span className='absolute top-3 right-4 h-4 w-1 rotate-[18deg] rounded-full bg-[var(--primary)]' />
          <span className='absolute top-6 right-0 h-1 w-4 rotate-[-18deg] rounded-full bg-[var(--primary)]' />
        </div>

        <div className='inline-flex items-center gap-1 rounded-full border border-(--stroke) bg-(--surface-subtle) px-2.5 py-1 text-[11px] font-semibold text-(--primary)'>
          <Zap size={10} fill='currentColor' />
          {props.verified ? 'EMAIL CONFIRMED' : 'ONE LAST STEP'}
        </div>
        <h1 className='mt-1 font-[Manrope,sans-serif] text-[clamp(20px,5vw,27px)] leading-tight font-extrabold tracking-[-1.2px] text-(--text-primary)'>
          {props.verified
            ? 'Your email is verified'
            : props.token
              ? 'Confirm your email'
              : 'Check your inbox'}
        </h1>
        <p className='mt-2 mb-4 max-w-125 text-sm leading-relaxed text-(--text-muted)'>
          {props.verified
            ? 'Your account is ready. Sign in to open your encrypted workspace.'
            : props.token
              ? 'Confirm your email address to finish setting up your account.'
              : props.emailSent
                ? `We sent a verification link to ${props.email || 'your email address'}. Open it to continue.`
                : 'Enter the email address you registered with and we’ll send a fresh verification link if it needs one.'}
        </p>

        {props.verified ? (
          <button
            className='inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--page-bg)] transition-opacity hover:opacity-90'
            type='button'
            onClick={props.onSignIn}
          >
            Continue to sign in <ArrowRight size={17} />
          </button>
        ) : (
          <>
            {props.token && (
              <form className='mb-3 grid gap-2' onSubmit={props.onVerify}>
                {props.error && (
                  <div
                    className='flex items-start gap-2 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-xs leading-relaxed text-[var(--danger)]'
                    role='alert'
                  >
                    <ShieldAlert className='mt-0.5 shrink-0' size={16} />
                    {props.error}
                  </div>
                )}
                <button
                  className='inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--page-bg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'
                  type='submit'
                  disabled={props.busy}
                >
                  {props.busy ? 'Verifying…' : 'Verify email address'}
                  {!props.busy && <Check size={18} />}
                </button>
              </form>
            )}

            <form className='grid gap-2' onSubmit={props.onResend}>
              <label
                className='text-xs font-semibold text-[var(--text-primary)]'
                htmlFor='verification-email'
              >
                Email address
              </label>
              <div className='flex min-h-11 items-center gap-2.5 rounded-xl border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 focus-within:border-[var(--focus-ring)] focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/20'>
                <Mail
                  className='shrink-0 text-[var(--text-muted)]'
                  size={17}
                  aria-hidden='true'
                />
                <input
                  id='verification-email'
                  type='email'
                  autoComplete='email'
                  required
                  value={props.email}
                  className='min-w-0 flex-1 border-0 bg-transparent py-2 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]'
                  onChange={(event) => props.onEmailChange(event.target.value)}
                  placeholder='you@company.com'
                />
              </div>
              {!props.token && props.error && (
                <div
                  className='flex items-start gap-2 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-xs leading-relaxed text-[var(--danger)]'
                  role='alert'
                >
                  <ShieldAlert className='mt-0.5 shrink-0' size={16} />
                  {props.error}
                </div>
              )}
              {props.emailSent && !props.token && !props.error && (
                <p
                  className='rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] p-2.5 text-xs leading-relaxed text-[var(--text-primary)]'
                  role='status'
                >
                  If this address needs verification, a link has been sent.
                </p>
              )}
              <button
                className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${
                  props.token
                    ? 'border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--text-primary)] hover:bg-[var(--surface-raised)]'
                    : 'bg-[var(--primary)] text-[var(--page-bg)] hover:opacity-90'
                }`}
                type='submit'
                disabled={props.busy}
              >
                {props.busy ? (
                  <>
                    <RefreshCw className='animate-spin' size={18} />
                    Sending…
                  </>
                ) : (
                  <>
                    <RefreshCw size={18} />
                    Resend verification link
                  </>
                )}
              </button>
            </form>
          </>
        )}

        <div className='mt-3 flex items-center gap-2 rounded-xl border border-(--tertiary) bg-[var(--surface-subtle)] p-3 text-xs leading-relaxed'>
          <span className='grid size-7 shrink-0 place-items-center rounded-lg bg-[var(--tertiary)] text-[var(--page-bg)]'>
            <LockKeyhole size={16} />
          </span>
          <span className='min-w-0 border-l border-(--tertiary) pl-3'>
            <strong className='block font-semibold text-(--text-primary)'>
              Email verification protects your account.
            </strong>
            <span className='text-[11px] text-(--text-muted)'>
              Sign-in and vault access stay locked until your address is
              verified.
            </span>
          </span>
        </div>

        <div className='mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-(--text-muted)'>
          <span>Did you already verify?</span>
          <button
            className='inline-flex min-h-9 items-center justify-center rounded-lg border border-(--stroke) bg-(--surface) px-3 font-semibold text-var--text-primary) transition-colors hover:bg-(--surface-subtle) cursor-pointer'
            type='button'
            onClick={props.onSignIn}
          >
            Sign in
          </button>
        </div>
      </section>
      <p className='relative z-10 mt-2 text-center text-xs text-(--text-muted)'>
        Verification links expire after 24 hours.
      </p>
    </main>
  );
}
