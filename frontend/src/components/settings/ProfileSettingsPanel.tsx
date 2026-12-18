import { useState, type FormEvent } from 'react'
import { CheckCircle2, KeyRound, Shield, UserRound } from 'lucide-react'
import { changeAccountPassword, type AccountProfile } from '../../features/shared/api'

interface ProfileSettingsPanelProps {
  profile: AccountProfile | null
  accessToken?: string
  email?: string
}

function roleLabel(profile: AccountProfile | null): string {
  if (!profile) return 'Local vault'
  if (profile.role === 'system_admin') return 'System administrator'
  if (!profile.workspaceRole) return 'Personal account'
  return profile.workspaceRole
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function accountCreatedLabel(createdAt?: string): string {
  if (!createdAt) return 'Not available'
  const date = new Date(createdAt)
  return Number.isNaN(date.getTime())
    ? 'Not available'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(date)
}

export default function ProfileSettingsPanel({
  profile,
  accessToken,
  email,
}: ProfileSettingsPanelProps) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const accountEmail = profile?.email ?? email
  const isWorkspaceAdmin =
    profile?.workspaceRole === 'owner' || profile?.workspaceRole === 'admin'

  const handlePasswordChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setNotice('')
    if (!accessToken) {
      setError('Sign in to an account before changing its password.')
      return
    }
    if (newPassword.length < 12) {
      setError('Your new password must be at least 12 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('The new password and confirmation do not match.')
      return
    }

    setSaving(true)
    try {
      await changeAccountPassword(accessToken, currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setNotice('Your account password has been updated.')
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not change your account password.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className='grid gap-5'>
      <section className='overflow-hidden rounded-2xl border border-[var(--stroke)] bg-[var(--surface)]'>
        <div className='flex flex-wrap items-center gap-4 border-b border-[var(--stroke)] p-5 sm:p-6'>
          <span className='grid size-14 shrink-0 place-items-center rounded-2xl bg-[var(--surface-subtle)] text-[var(--secondary)]'>
            <UserRound size={25} />
          </span>
          <span className='min-w-0 flex-1'>
            <h2 className='text-lg font-semibold text-[var(--text-primary)]'>
              {accountEmail ?? 'Local vault profile'}
            </h2>
            <p className='mt-1 text-sm text-[var(--text-muted)]'>
              Account details and the access currently assigned to you.
            </p>
          </span>
          {profile && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                profile.emailVerified
                  ? 'bg-[var(--surface-subtle)] text-[var(--primary)]'
                  : 'bg-[var(--danger-soft)] text-[var(--danger)]'
              }`}
            >
              {profile.emailVerified && <CheckCircle2 size={14} />}
              {profile.emailVerified ? 'Email verified' : 'Email not verified'}
            </span>
          )}
        </div>
        <dl className='grid divide-y divide-[var(--stroke)] sm:grid-cols-2 sm:divide-y-0'>
          <div className='grid gap-1.5 border-b border-[var(--stroke)] px-5 py-4 sm:border-r sm:px-6'>
            <dt className='text-xs font-medium text-[var(--text-muted)]'>
              Sign-in email
            </dt>
            <dd className='break-all text-sm font-medium text-[var(--text-primary)]'>
              {accountEmail ?? 'Local-only account'}
            </dd>
          </div>
          <div className='grid gap-1.5 border-b border-[var(--stroke)] px-5 py-4 sm:px-6'>
            <dt className='text-xs font-medium text-[var(--text-muted)]'>
              Account access
            </dt>
            <dd className='text-sm font-medium text-[var(--text-primary)]'>
              {roleLabel(profile)}
            </dd>
          </div>
          <div className='grid gap-1.5 px-5 py-4 sm:border-r sm:px-6'>
            <dt className='text-xs font-medium text-[var(--text-muted)]'>
              Workspace role
            </dt>
            <dd className='text-sm font-medium text-[var(--text-primary)]'>
              {profile?.workspaceRole ? roleLabel(profile) : 'No workspace role'}
            </dd>
          </div>
          <div className='grid gap-1.5 border-t border-[var(--stroke)] px-5 py-4 sm:px-6'>
            <dt className='text-xs font-medium text-[var(--text-muted)]'>
              Account created
            </dt>
            <dd className='text-sm font-medium text-[var(--text-primary)]'>
              {accountCreatedLabel(profile?.createdAt)}
            </dd>
          </div>
        </dl>
      </section>

      <section className='rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] p-5 sm:p-6'>
        <div className='flex items-start gap-3'>
          <span className='grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--surface-subtle)] text-[var(--secondary)]'>
            <Shield size={19} />
          </span>
          <div>
            <h2 className='text-base font-semibold text-[var(--text-primary)]'>
              Role-based access
            </h2>
            <p className='mt-1 text-sm leading-relaxed text-[var(--text-muted)]'>
              {profile?.role === 'system_admin'
                ? 'Your system administrator role grants access to the privileged system console.'
                : isWorkspaceAdmin
                  ? 'Your workspace role enables project creation, member-role administration, and workspace administration tools.'
                  : profile?.workspaceRole
                    ? 'Your access is scoped to your assigned workspace projects. Workspace administration controls are reserved for owners and administrators.'
                    : 'This device is using a local vault. Account and workspace permissions apply only when you sign in.'}
            </p>
          </div>
        </div>
      </section>

      {accessToken ? (
        <section className='rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] p-5 sm:p-6'>
          <div className='mb-5 flex items-start gap-3'>
            <span className='grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--surface-subtle)] text-[var(--primary)]'>
              <KeyRound size={19} />
            </span>
            <div>
              <h2 className='text-base font-semibold text-[var(--text-primary)]'>
                Change account password
              </h2>
              <p className='mt-1 text-sm leading-relaxed text-[var(--text-muted)]'>
                Use at least 12 characters. This password protects your account;
                it is separate from your vault passphrase.
              </p>
            </div>
          </div>
          <form
            className='grid gap-4 sm:grid-cols-2'
            onSubmit={(event) => void handlePasswordChange(event)}
          >
            <label className='grid gap-1.5 text-sm font-medium text-[var(--text-primary)] sm:col-span-2'>
              Current account password
              <input
                autoComplete='current-password'
                className='min-h-11 rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--focus-ring)]'
                required
                type='password'
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            </label>
            <label className='grid gap-1.5 text-sm font-medium text-[var(--text-primary)]'>
              New password
              <input
                autoComplete='new-password'
                className='min-h-11 rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--focus-ring)]'
                minLength={12}
                required
                type='password'
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
            </label>
            <label className='grid gap-1.5 text-sm font-medium text-[var(--text-primary)]'>
              Confirm new password
              <input
                autoComplete='new-password'
                className='min-h-11 rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--focus-ring)]'
                minLength={12}
                required
                type='password'
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </label>
            {error && (
              <p
                className='rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)] sm:col-span-2'
                role='alert'
              >
                {error}
              </p>
            )}
            {notice && (
              <p
                className='rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] p-3 text-sm text-[var(--primary)] sm:col-span-2'
                role='status'
              >
                {notice}
              </p>
            )}
            <div className='flex justify-end sm:col-span-2'>
              <button
                className='min-h-11 rounded-lg bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--page-bg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'
                disabled={saving}
                type='submit'
              >
                {saving ? 'Updating password…' : 'Update password'}
              </button>
            </div>
          </form>
        </section>
      ) : (
        <p className='rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] p-4 text-sm leading-relaxed text-[var(--text-muted)]'>
          Account password management is unavailable for a local-only vault.
        </p>
      )}
    </div>
  )
}
