import {
  Fingerprint,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

interface LoadingScreenProps {
  message: string;
  error?: string;
  onRetry?: () => void;
  onSignOut?: () => void;
}

export default function LoadingScreen({
  message,
  error,
  onRetry,
  onSignOut,
}: LoadingScreenProps) {
  const isError = Boolean(error);

  return (
    <main className='relative isolate flex min-h-dvh w-full items-center justify-center overflow-x-hidden bg-[var(--page-bg)] px-4 py-5 text-[var(--text-primary)]'>
      {/* Background decoration */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 -z-10 overflow-hidden'
      >
        <div className='absolute -right-32 -top-40 size-[400px] rounded-full bg-[var(--primary-soft)] opacity-50 blur-[100px]' />
        <div className='absolute -bottom-40 -left-32 size-[400px] rounded-full bg-[var(--surface-subtle)] opacity-80 blur-[100px]' />

        <div
          className='absolute inset-0 opacity-[0.025]'
          style={{
            backgroundImage:
              'radial-gradient(var(--text-primary) 0.7px, transparent 0.7px)',
            backgroundSize: '22px 22px',
          }}
        />
      </div>

      {/* Content */}
      <div className='relative w-full max-w-[430px]'>
        {/* Main card */}
        <section
          aria-labelledby='screen-title'
          className='overflow-hidden rounded-[24px] border border-[var(--stroke)] bg-[var(--surface)] shadow-[0_24px_70px_-30px_rgba(0,0,0,0.20)]'
        >
          {/* Card content */}
          <div className='px-6 pb-6 pt-7 sm:px-8 sm:pb-8 sm:pt-8'>
            {/* Brand */}
            <div className='mb-9 flex items-center justify-center'>
              <a
                href='/'
                aria-label='DevVault home'
                className='group inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-ring)]'
              >
                <span className='grid size-9 place-items-center overflow-hidden rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] shadow-sm'>
                  <img
                    src='/app-icon.svg'
                    alt=''
                    className='size-full object-cover'
                  />
                </span>

                <span className='font-[Manrope,sans-serif] text-[20px] font-extrabold tracking-[-1px]'>
                  devvault<span className='text-[var(--primary)]'>.</span>
                </span>
              </a>
            </div>

            {/* Status heading */}
            <div className='mb-6 text-center'>
              <div className='mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--stroke)] bg-[var(--surface-subtle)] px-3 py-1.5'>
                <span
                  className={`size-1.5 rounded-full ${
                    isError
                      ? 'bg-[var(--danger)]'
                      : 'animate-pulse bg-[var(--primary)]'
                  }`}
                />
                <span className='text-[10px] font-bold uppercase tracking-[1.5px] text-[var(--text-muted)]'>
                  {isError ? 'Connection status' : 'Security check'}
                </span>
              </div>

              <h1
                id='screen-title'
                className='font-[Manrope,sans-serif] text-[22px] font-bold tracking-[-0.9px] sm:text-2xl'
              >
                {isError ? 'Something went wrong' : 'Securing your vault'}
              </h1>

              <p className='mx-auto mt-2 max-w-[300px] text-[13px] leading-relaxed text-[var(--text-muted)]'>
                {isError
                  ? 'We encountered a problem while checking your session.'
                  : 'Please wait while we verify your session and secure your vault.'}
              </p>
            </div>

            {/* Integrated status card */}
            <div
              role={isError ? 'alert' : 'status'}
              aria-live='polite'
              className={`flex items-start gap-3.5 rounded-2xl border p-4 ${
                isError
                  ? 'border-[var(--danger-border)] bg-[var(--danger-soft)]'
                  : 'border-[var(--stroke)] bg-[var(--surface-subtle)]'
              }`}
            >
              {/* Icon */}
              <div
                className={`grid size-11 shrink-0 place-items-center rounded-xl border ${
                  isError
                    ? 'border-[var(--danger-border)] bg-[var(--surface)] text-[var(--danger)]'
                    : 'border-[var(--stroke)] bg-[var(--surface)] text-[var(--primary)]'
                }`}
              >
                {isError ? (
                  <ShieldAlert size={21} strokeWidth={1.8} />
                ) : (
                  <Fingerprint size={21} strokeWidth={1.8} />
                )}
              </div>

              {/* Status message */}
              <div className='min-w-0 flex-1 pt-0.5'>
                <h2 className='text-[13px] font-bold tracking-[-0.2px]'>
                  {isError
                    ? 'Connection interrupted'
                    : 'Verifying your session'}
                </h2>

                <p className='mt-1 text-[12px] leading-[1.7] text-[var(--text-muted)]'>
                  {error ||
                    message ||
                    'Please wait while we check your account.'}
                </p>
              </div>
            </div>

            {/* Loading indicator */}
            {!isError && (
              <div className='mt-5 h-1 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]'>
                <div className='h-full w-1/3 animate-[loading_1.5s_ease-in-out_infinite] rounded-full bg-[var(--primary)]' />
              </div>
            )}

            {/* Recovery actions */}
            {(onRetry || onSignOut) && (
              <div className='mt-6 space-y-3'>
                {onRetry && (
                  <button
                    type='button'
                    onClick={onRetry}
                    className='group inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-[var(--primary)] px-5 text-[13px] font-bold text-white shadow-sm transition-all duration-200 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--focus-ring)] active:scale-[0.99]'
                  >
                    <RefreshCw
                      size={16}
                      strokeWidth={2}
                      className='transition-transform duration-500 group-hover:rotate-180'
                    />
                    Retry account check
                  </button>
                )}

                {onSignOut && (
                  <button
                    type='button'
                    onClick={onSignOut}
                    className='group inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--stroke)] bg-[var(--surface)] px-5 text-[13px] font-semibold text-[var(--text-primary)] transition-colors duration-200 hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--focus-ring)]'
                  >
                    Sign in again
                    <ArrowRight
                      size={14}
                      className='text-[var(--text-muted)] transition-transform group-hover:translate-x-1'
                    />
                  </button>
                )}
              </div>
            )}

            {/* Loading without recovery actions */}
            {!onRetry && !onSignOut && !isError && (
              <div className='mt-6 flex items-center justify-center gap-2 text-xs text-[var(--text-muted)]'>
                <RefreshCw size={13} className='animate-spin' />
                Please don't close this window
              </div>
            )}
          </div>
        </section>

        {/* Security footer */}
        <footer className='mt-5 flex flex-col items-center gap-2'>
          <div className='flex items-center gap-2 text-[var(--text-muted)]'>
            <ShieldCheck size={14} strokeWidth={1.8} />
            <span className='text-[11px] font-medium'>
              Zero-knowledge local vault
            </span>
          </div>

          <p className='text-[10px] text-[var(--text-muted)] opacity-70'>
            Your encryption keys stay on your device.
          </p>
        </footer>
      </div>

      <style>{`
        @keyframes loading {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(300%); }
        }
      `}</style>
    </main>
  );
}
