import type { FormEvent } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  HardDrive,
  LockKeyhole,
  Shield,
  ShieldAlert,
} from 'lucide-react';
import type { AccountProfile } from '../../features/shared/api';
import type { VaultDirectoryHandle } from '../../features/vault/vault';

interface AccountAuthScreenProps {
  mode: 'register' | 'login' | 'unlock';
  profile: AccountProfile | null;
  vaultAvailable: boolean;
  inviteCode: string;
  invitedEmail: string | null;
  invitationLookupError: string;
  email: string;
  accountPassword: string;
  confirmAccountPassword: string;
  passphrase: string;
  showAccountPassword: boolean;
  showConfirmAccountPassword: boolean;
  showPassphrase: boolean;
  busy: boolean;
  error: string;
  legacyLocalUnlock: boolean;
  directoryHandle: VaultDirectoryHandle | null;
  directoryError: string;
  vaultResetOpen: boolean;
  vaultResetChallenge: { challengeId: string; expiresAt: string } | null;
  vaultResetAuthorized: boolean;
  vaultResetCode: string;
  vaultResetAcknowledged: boolean;
  vaultResetError: string;
  vaultResetBusy: boolean;
  onEmailChange: (value: string) => void;
  onAccountPasswordChange: (value: string) => void;
  onConfirmAccountPasswordChange: (value: string) => void;
  onPassphraseChange: (value: string) => void;
  onToggleAccountPassword: () => void;
  onToggleConfirmAccountPassword: () => void;
  onTogglePassphrase: () => void;
  onRegistration: (event: FormEvent<HTMLFormElement>) => void;
  onLogin: (event: FormEvent<HTMLFormElement>) => void;
  onUnlock: (event: FormEvent<HTMLFormElement>) => void;
  onChooseDirectory: () => void;
  onNavigate: (
    screen: 'landing' | 'register' | 'login' | 'forgot-password',
  ) => void;
  onSavePendingProjectShare: () => void;
  onSignOut: () => void;
  onBackToLogin: () => void;
  onOpenVaultReset: () => void;
  onRequestVaultReset: (event: FormEvent<HTMLFormElement>) => void;
  onConfirmVaultReset: (event: FormEvent<HTMLFormElement>) => void;
  onCompleteVaultReset: () => void;
  onCancelVaultReset: () => void;
  onVaultResetCodeChange: (value: string) => void;
  onVaultResetAcknowledgedChange: (value: boolean) => void;
  onOpenLegacyUnlock: () => void;
}

export default function AccountAuthScreen(props: AccountAuthScreenProps) {
  const isRegister = props.mode === 'register';
  const isLogin = props.mode === 'login';
  const isUnlock = props.mode === 'unlock';

  return (
    <main className='relative flex min-h-dvh flex-col items-center overflow-x-clip bg-[var(--page-bg)] px-4 pt-5 pb-4 sm:px-6 sm:pt-6 sm:pb-5'>
      <div className='pointer-events-none absolute top-[18%] left-[9%] size-[360px] rounded-full bg-[var(--primary)] opacity-[.08] blur-[70px]' />
      <div className='pointer-events-none absolute right-[10%] bottom-[10%] size-[360px] rounded-full bg-[var(--secondary)] opacity-[.06] blur-[70px]' />
      <div className='relative z-[1] flex w-full max-w-[1080px] items-center justify-between'>
        <a
          className='flex items-center gap-2.5 font-[Manrope,sans-serif] text-[19px] font-extrabold tracking-[-1px] text-[var(--text-primary)] no-underline'
          href='/'
          aria-label='DevVault home'
          onClick={(event) => {
            event.preventDefault();
            props.onNavigate('landing');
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
          <span className='size-1.5 rounded-full bg-[var(--primary)]' />{' '}
          {isRegister
            ? 'Create your account'
            : props.profile
              ? 'Encrypted vault'
              : 'Developer vault'}
        </span>
      </div>

      <div className='flex w-full flex-1 flex-col items-center py-3'>
        <section
          className={`relative z-10 w-full rounded-2xl border border-(--stroke) bg-[var(--surface)] px-5 pt-6 pb-5 shadow-[0_24px_70px_#0002] sm:px-8 sm:pt-8 sm:pb-7 ${isRegister ? 'max-h-[calc(100dvh-85px)] max-w-[500px] overflow-y-auto sm:max-h-[calc(100dvh-104px)]' : isUnlock ? 'max-w-[500px]' : 'max-w-[430px]'}`}
        >
          <div className='flex justify-start gap-5'>
            <div className='mb-5 grid size-12 place-items-center rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--primary)]'>
              <LockKeyhole size={23} />
            </div>
            <p className='mb-2 text-xs font-semibold tracking-[0.12em] text-(--primary)'>
              {isRegister
                ? 'YOUR DEV SECRETS, ORGANIZED'
                : isUnlock
                  ? 'ACCOUNT READY'
                  : 'WELCOME BACK'}
            </p>
          </div>
          <h1 className='m-0 font-[Manrope,sans-serif] text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl'>
            {isRegister
              ? 'Create your account'
              : isUnlock
                ? 'Unlock your vault'
                : 'Sign in to DevVault'}
          </h1>
          <p className='mt-2 mb-6 text-sm leading-relaxed text-[var(--text-muted)]'>
            {isRegister
              ? 'Create your account, verify your email, then set up your private encrypted vault.'
              : isUnlock
                ? props.profile?.storageMode
                  ? `Your existing ${props.profile.storageMode === 'cloud' ? 'storage' : props.profile.storageMode === 'hybrid' ? 'hybrid' : 'local'} vault is encrypted. Use your vault passphrase to unlock it.`
                  : 'Your projects are encrypted separately. Use your vault passphrase to unlock them.'
                : 'Sign in to continue to your encrypted developer vault.'}
          </p>

          {isRegister ? (
            <form
              onSubmit={props.onRegistration}
              className='flex flex-col items-stretch'
            >
              <label
                className='mb-2 text-sm font-medium text-[var(--text-primary)]'
                htmlFor='account-email'
              >
                Email address
              </label>
              <input
                className='mb-4 min-h-11 w-full rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20'
                id='account-email'
                type='email'
                autoComplete='email'
                required
                readOnly={Boolean(props.inviteCode)}
                value={
                  props.inviteCode ? (props.invitedEmail ?? '') : props.email
                }
                onChange={(event) => props.onEmailChange(event.target.value)}
                placeholder={
                  props.inviteCode ? 'Checking invitation…' : 'you@company.com'
                }
              />
              <label
                className='mb-2 text-sm font-medium text-[var(--text-primary)]'
                htmlFor='account-password'
              >
                Account password
              </label>
              <div className='relative mb-3.5'>
                <input
                  className='mb-0 min-h-11 w-full rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] py-0 pr-12 pl-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20'
                  id='account-password'
                  type={props.showAccountPassword ? 'text' : 'password'}
                  autoComplete='new-password'
                  minLength={12}
                  required
                  value={props.accountPassword}
                  onChange={(event) =>
                    props.onAccountPasswordChange(event.target.value)
                  }
                  placeholder='At least 12 characters'
                />
                <button
                  type='button'
                  className='absolute top-1 right-1 grid size-9 place-items-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                  aria-label='Toggle account password'
                  onClick={props.onToggleAccountPassword}
                >
                  {props.showAccountPassword ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              </div>
              <label
                className='mb-2 text-sm font-medium text-[var(--text-primary)]'
                htmlFor='confirm-account-password'
              >
                Confirm account password
              </label>
              <div className='relative mb-3.5'>
                <input
                  className='mb-0 min-h-11 w-full rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] py-0 pr-12 pl-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20'
                  id='confirm-account-password'
                  type={props.showConfirmAccountPassword ? 'text' : 'password'}
                  autoComplete='new-password'
                  required
                  value={props.confirmAccountPassword}
                  onChange={(event) =>
                    props.onConfirmAccountPasswordChange(event.target.value)
                  }
                  placeholder='Re-enter your account password'
                />
                <button
                  type='button'
                  className='absolute top-1 right-1 grid size-9 place-items-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                  aria-label='Toggle confirmation password'
                  onClick={props.onToggleConfirmAccountPassword}
                >
                  {props.showConfirmAccountPassword ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              </div>
              {props.inviteCode && (
                <div className='mb-3 flex items-center gap-2 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] p-3 text-sm text-[var(--secondary)]'>
                  <Shield size={14} />
                  {props.invitedEmail ? (
                    <>
                      This invitation is addressed to{' '}
                      <strong>{props.invitedEmail}</strong>
                    </>
                  ) : (
                    props.invitationLookupError || 'Verifying this invitation…'
                  )}
                </div>
              )}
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
                disabled={
                  props.busy ||
                  (Boolean(props.inviteCode) && !props.invitedEmail)
                }
              >
                {props.busy ? (
                  <span className='size-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                ) : (
                  <>
                    Create account <ArrowRight size={17} />
                  </>
                )}
              </button>
              {props.inviteCode && (
                <p className='mt-4 text-center text-sm text-[var(--text-muted)]'>
                  Already have an account?{' '}
                  <a
                    href='/login'
                    onClick={(event) => {
                      event.preventDefault();
                      props.onSavePendingProjectShare();
                      props.onNavigate('login');
                    }}
                  >
                    <span className='font-medium text-[var(--primary)] hover:underline'>
                      Sign in to accept this project invitation
                    </span>
                  </a>
                </p>
              )}
            </form>
          ) : isLogin ? (
            <form
              onSubmit={props.onLogin}
              className='flex flex-col items-stretch'
            >
              <label
                className='mb-2 text-sm font-medium text-[var(--text-primary)]'
                htmlFor='account-email'
              >
                Email address
              </label>
              <input
                className='mb-4 min-h-11 w-full rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20'
                id='account-email'
                type='email'
                autoComplete='email'
                required
                value={props.email}
                onChange={(event) => props.onEmailChange(event.target.value)}
                placeholder='you@company.com'
              />
              <label
                className='mb-2 text-sm font-medium text-[var(--text-primary)]'
                htmlFor='account-password'
              >
                Account password
              </label>
              <div className='relative mb-3.5'>
                <input
                  className='mb-0 min-h-11 w-full rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] py-0 pr-12 pl-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20'
                  id='account-password'
                  type={props.showAccountPassword ? 'text' : 'password'}
                  autoComplete='current-password'
                  required
                  value={props.accountPassword}
                  onChange={(event) =>
                    props.onAccountPasswordChange(event.target.value)
                  }
                  placeholder='Enter your account password'
                />
                <button
                  type='button'
                  className='absolute top-1 right-1 grid size-9 place-items-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                  aria-label='Toggle account password'
                  onClick={props.onToggleAccountPassword}
                >
                  {props.showAccountPassword ? (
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
                className='mt-1 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-(--primary) px-4 text-sm font-semibold text-(--page-bg) transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer'
                disabled={props.busy}
              >
                {props.busy ? (
                  <span className='size-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                ) : (
                  <>
                    Sign in <ArrowRight size={17} />
                  </>
                )}
              </button>
              <button
                className='mt-2 min-h-9 self-end rounded-lg px-2 text-sm font-medium text-[var(--primary)] hover:underline'
                type='button'
                onClick={() => props.onNavigate('forgot-password')}
              >
                Forgot your account password?
              </button>
              {props.vaultAvailable && (
                <button
                  type='button'
                  className='cursor-pointer mt-3 inline-flex min-h-12 w-full items-center justify-center gap-1 rounded-lg border border-(--stroke) bg-(--surface-subtle) px-4 text-sm font-semibold text-(--text-primary) whitespace-normal transition-colors hover:bg-(--surface-raised) disabled:cursor-not-allowed disabled:opacity-50'
                  onClick={props.onOpenLegacyUnlock}
                  disabled={props.busy}
                >
                  <HardDrive size={17} />
                  Unlock an existing local-only vault on this device
                </button>
              )}
              <p className='mt-4 text-center text-sm text-(--text-muted)'>
                Don’t have an account?{' '}
                <a
                  className='font-medium text-(--primary) hover:underline'
                  href='/register'
                  onClick={(event) => {
                    event.preventDefault();
                    props.onNavigate('register');
                  }}
                >
                  Register here
                </a>
              </p>
            </form>
          ) : (
            <form
              onSubmit={props.onUnlock}
              className='flex flex-col items-stretch'
            >
              <label
                className='mb-2 text-sm font-semibold text-[var(--text-primary)]'
                htmlFor='vault-passphrase'
              >
                Vault passphrase
              </label>
              <div className='relative mb-3.5'>
                <input
                  className='mb-0 min-h-12 w-full rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] py-0 pr-12 pl-3 text-base text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20'
                  id='vault-passphrase'
                  type={props.showPassphrase ? 'text' : 'password'}
                  autoComplete='current-password'
                  required
                  value={props.passphrase}
                  onChange={(event) =>
                    props.onPassphraseChange(event.target.value)
                  }
                  placeholder='Enter your vault passphrase'
                />
                <button
                  type='button'
                  className='absolute top-1.5 right-1.5 grid size-9 place-items-center rounded-lg border border-transparent text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                  aria-label='Toggle vault passphrase'
                  onClick={props.onTogglePassphrase}
                >
                  {props.showPassphrase ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              </div>
              <p className='mt-3 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] px-3 py-2.5 text-sm leading-relaxed text-[var(--text-muted)]'>
                Your vault passphrase cannot be recovered. If you have lost it,
                you can request a destructive reset using your account password.
              </p>
              {props.profile &&
                (props.profile.storageMode === 'local' ||
                  props.profile.storageMode === 'hybrid') && (
                  <div className='mb-3 grid grid-cols-1 items-center gap-3 rounded-xl border border-[var(--stroke)] bg-[var(--surface)] p-4 sm:grid-cols-[1fr_auto]'>
                    <div className='flex flex-col gap-1'>
                      <strong className='text-sm font-semibold text-[var(--text-primary)]'>
                        Vault folder{' '}
                        <span className='ml-1 text-xs font-medium text-[var(--danger)]'>
                          Required
                        </span>
                      </strong>
                      <small className='text-xs leading-relaxed text-[var(--text-muted)]'>
                        {props.directoryHandle
                          ? `Selected: ${props.directoryHandle.name}`
                          : 'Select the folder chosen during account setup.'}
                      </small>
                    </div>
                    <button
                      type='button'
                      className='min-h-10 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] px-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-raised)]'
                      onClick={props.onChooseDirectory}
                    >
                      {props.directoryHandle
                        ? 'Change folder'
                        : 'Select folder'}
                    </button>
                  </div>
                )}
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
                className='mt-1 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--page-bg)] shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'
                disabled={props.busy}
              >
                {props.busy ? (
                  <span className='size-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                ) : (
                  <>
                    Unlock vault <ArrowRight size={17} />
                  </>
                )}
              </button>
              {props.profile && (
                <button
                  type='button'
                  className='mt-3 min-h-11 w-full rounded-lg border border-[var(--stroke)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-subtle)]'
                  onClick={props.onSignOut}
                >
                  Sign in with a different account
                </button>
              )}
              {props.profile && (
                <section
                  className={`mt-4 text-left ${
                    props.vaultResetOpen
                      ? 'rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] p-4'
                      : ''
                  }`}
                >
                  {!props.vaultResetOpen ? (
                    <button
                      className='flex min-h-12 w-full items-start gap-3 rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] p-3 text-left transition-colors hover:border-[var(--danger-border)]'
                      type='button'
                      onClick={props.onOpenVaultReset}
                    >
                      <ShieldAlert
                        className='mt-0.5 shrink-0 text-[var(--danger)]'
                        size={18}
                      />
                      <span className='grid gap-1'>
                        <strong className='text-sm font-semibold text-[var(--text-primary)]'>
                          Forgot your vault passphrase?
                        </strong>
                        <span className='text-xs leading-relaxed text-[var(--text-muted)]'>
                          Start a destructive reset. Existing encrypted secrets
                          cannot be recovered.
                        </span>
                      </span>
                    </button>
                  ) : (
                    <>
                      <h2 className='text-base font-semibold text-[var(--danger)]'>
                        Destructive vault reset
                      </h2>
                      <p className='mt-2 text-sm leading-relaxed text-[var(--text-primary)]'>
                        This cannot recover old secrets. It deletes the
                        server-held encrypted vault and this browser&apos;s
                        vault record.
                      </p>
                      {props.vaultResetAuthorized ? (
                        <button
                          className='mt-4 min-h-11 rounded-lg bg-[var(--danger)] px-4 text-sm font-semibold text-white disabled:opacity-50'
                          type='button'
                          disabled={props.vaultResetBusy}
                          onClick={props.onCompleteVaultReset}
                        >
                          {props.vaultResetBusy
                            ? 'Cleaning browser vault…'
                            : 'Retry browser cleanup'}
                        </button>
                      ) : !props.vaultResetChallenge ? (
                        <form
                          className='mt-4 grid gap-3'
                          onSubmit={props.onRequestVaultReset}
                        >
                          <label
                            className='grid gap-1.5 text-sm font-medium text-[var(--text-primary)]'
                            htmlFor='reset-account-password'
                          >
                            Confirm with your account password
                            <input
                              className='min-h-11 rounded-lg border border-[var(--stroke)] bg-[var(--surface)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--focus-ring)]'
                              id='reset-account-password'
                              type='password'
                              autoComplete='current-password'
                              required
                              value={props.accountPassword}
                              onChange={(event) =>
                                props.onAccountPasswordChange(
                                  event.target.value,
                                )
                              }
                            />
                          </label>
                          <button
                            className='mt-1 min-h-11 rounded-lg bg-[var(--secondary)] px-4 text-sm font-semibold text-white disabled:opacity-50'
                            type='submit'
                            disabled={props.vaultResetBusy}
                          >
                            {props.vaultResetBusy
                              ? 'Requesting code…'
                              : 'Request reset code'}
                          </button>
                        </form>
                      ) : (
                        <form
                          className='mt-4 grid gap-3'
                          onSubmit={props.onConfirmVaultReset}
                        >
                          <p className='text-sm leading-relaxed text-[var(--text-muted)]'>
                            Enter the six-digit verification code. Expires{' '}
                            {new Date(
                              props.vaultResetChallenge.expiresAt,
                            ).toLocaleString()}
                            .
                          </p>
                          <label
                            className='grid gap-1.5 text-sm font-medium text-[var(--text-primary)]'
                            htmlFor='vault-reset-code'
                          >
                            Verification code
                            <input
                              className='min-h-11 rounded-lg border border-[var(--stroke)] bg-[var(--surface)] px-3 text-center font-mono text-lg tracking-[0.4em] text-[var(--text-primary)] outline-none focus:border-[var(--focus-ring)]'
                              id='vault-reset-code'
                              type='text'
                              inputMode='numeric'
                              autoComplete='one-time-code'
                              pattern='[0-9]{6}'
                              maxLength={6}
                              required
                              value={props.vaultResetCode}
                              onChange={(event) =>
                                props.onVaultResetCodeChange(
                                  event.target.value
                                    .replace(/\D/g, '')
                                    .slice(0, 6),
                                )
                              }
                            />
                          </label>
                          <label className='mt-1 flex items-start gap-2 text-sm leading-relaxed text-[var(--text-primary)]'>
                            <input
                              className='mt-1 size-4 accent-[var(--danger)]'
                              type='checkbox'
                              checked={props.vaultResetAcknowledged}
                              onChange={(event) =>
                                props.onVaultResetAcknowledgedChange(
                                  event.target.checked,
                                )
                              }
                            />
                            I understand that the old encrypted vault contents
                            will be permanently lost.
                          </label>
                          <button
                            className='mt-1 min-h-11 rounded-lg bg-[var(--danger)] px-4 text-sm font-semibold text-white disabled:opacity-50'
                            type='submit'
                            disabled={props.vaultResetBusy}
                          >
                            {props.vaultResetBusy
                              ? 'Resetting vault…'
                              : 'Permanently reset vault'}
                          </button>
                        </form>
                      )}
                      {props.vaultResetError && (
                        <p
                          className='mt-3 text-sm text-[var(--danger)]'
                          role='alert'
                        >
                          {props.vaultResetError}
                        </p>
                      )}
                      <button
                        className='mt-4 min-h-10 rounded-lg px-3 text-sm font-medium text-[var(--text-muted)] underline underline-offset-4 hover:text-[var(--text-primary)]'
                        type='button'
                        disabled={props.vaultResetBusy}
                        onClick={props.onCancelVaultReset}
                      >
                        Cancel reset
                      </button>
                    </>
                  )}
                </section>
              )}
            </form>
          )}

          <div className=' flex justify-between gap-3 text-xs text-[var(--text-muted)]'>
            <a
              className='font-medium text-[var(--primary)] no-underline hover:underline'
              href='/'
              onClick={(event) => {
                event.preventDefault();
                props.onNavigate('landing');
              }}
            >
              Back to DevVault
            </a>
            {isRegister && (
              <span className='ml-auto'>
                Already registered?{' '}
                <a
                  className='font-medium text-[var(--primary)] no-underline hover:underline'
                  href='/login'
                  onClick={(event) => {
                    event.preventDefault();
                    props.onNavigate('login');
                  }}
                >
                  Sign in
                </a>
              </span>
            )}
          </div>
        </section>
        {!isRegister && (
          <div className='mt-4 flex w-full max-w-130 items-start gap-3 rounded-xl border border-(--stroke) bg-(--surface) p-4 text-sm leading-relaxed text-(--text-muted)'>
            <Shield
              className='mt-0.5 shrink-0 text-[var(--primary)]'
              size={17}
            />
            <span>
              <strong className='text-[var(--text-primary)]'>
                Encrypted on your device
              </strong>
              <br />
              AES-256-GCM · PBKDF2 key derivation · PostgreSQL stores ciphertext
              only
            </span>
          </div>
        )}
      </div>
      <footer className='relative z-[1] flex w-full max-w-[1080px] items-center justify-between text-xs text-[var(--text-muted)]'>
        <span>
          DevVault <span className='px-1 text-[var(--text-muted)]'>·</span> Keep
          your secrets close.
        </span>
        <span className='inline-flex items-center gap-1.5'>
          <span className='size-1.5 rounded-full bg-[var(--primary)]' /> Works
          offline
        </span>
      </footer>
    </main>
  );
}
