import { useState } from 'react'
import {
  Clock3,
  Database,
  Fingerprint,
  LockKeyhole,
  Shield,
  Trash2,
} from 'lucide-react'
import type { AccountProfile } from '../../features/shared/api'
import type { Appearance } from '../../features/shared/useAppearance'
import AppearanceSettingsCard from '../../components/shared/AppearanceSettingsCard'
import ProfileSettingsPanel from '../../components/settings/ProfileSettingsPanel'

export type SettingsTab = 'appearance' | 'profile' | 'vault'

interface SettingsPageProps {
  accountEmail?: string
  accessToken?: string
  profile: AccountProfile | null
  vaultEmail: string
  appearance: Appearance
  initialTab?: SettingsTab
  onAppearanceChange: (appearance: Appearance) => void
  onDeleteVault: () => void
}

const TABS: Array<{ id: SettingsTab; label: string }> = [
  { id: 'appearance', label: 'Appearance' },
  { id: 'profile', label: 'Profile' },
  { id: 'vault', label: 'Vault & storage' },
]

export default function SettingsPage({
  accountEmail,
  accessToken,
  profile,
  vaultEmail,
  appearance,
  initialTab = 'appearance',
  onAppearanceChange,
  onDeleteVault,
}: SettingsPageProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab)

  return (
    <section className='mx-auto grid w-full min-w-0 max-w-[950px] content-start gap-6 px-4 pt-7 pb-[calc(32px+env(safe-area-inset-bottom))] sm:px-7 sm:pt-10 lg:px-11 lg:pb-16'>
      <header>
        <p className='text-xs font-semibold tracking-[0.14em] text-[var(--primary)]'>
          PREFERENCES
        </p>
        <h1 className='mt-2 font-[Manrope,sans-serif] text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl'>
          Settings
        </h1>
        <p className='mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]'>
          Manage your account, appearance, and local vault preferences.
        </p>
      </header>

      <div
        className='flex max-w-full gap-1 overflow-x-auto border-b border-[var(--stroke)]'
        role='tablist'
        aria-label='Settings sections'
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            id={`settings-tab-${tab.id}`}
            type='button'
            role='tab'
            aria-selected={activeTab === tab.id}
            aria-controls={`settings-panel-${tab.id}`}
            className={`min-h-11 shrink-0 appearance-none border-0 border-b-2 bg-transparent px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:shadow-[inset_0_-2px_0_var(--focus-ring)] ${
              activeTab === tab.id
                ? 'border-b-[var(--primary)] text-[var(--text-primary)]'
                : 'border-b-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div
        id={`settings-panel-${activeTab}`}
        role='tabpanel'
        aria-labelledby={`settings-tab-${activeTab}`}
        className='min-w-0'
      >
        {activeTab === 'appearance' ? (
          <div className='grid gap-5'>
            <div>
              <h2 className='text-base font-semibold text-[var(--text-primary)]'>
                Appearance
              </h2>
              <p className='mt-1 text-sm leading-relaxed text-[var(--text-muted)]'>
                Choose the color theme used across DevVault on this device.
              </p>
            </div>
            <AppearanceSettingsCard
              appearance={appearance}
              onAppearanceChange={onAppearanceChange}
            />
          </div>
        ) : activeTab === 'profile' ? (
          <ProfileSettingsPanel
            profile={profile}
            accessToken={accessToken}
            email={accountEmail ?? vaultEmail}
          />
        ) : (
          <div className='grid gap-4'>
            <article className='flex items-start gap-4 rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] p-5 sm:p-6'>
              <span className='grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--surface-subtle)] text-[var(--primary)]'>
                <LockKeyhole size={21} />
              </span>
              <div>
                <h2 className='text-base font-semibold text-[var(--text-primary)]'>
                  Vault protection
                </h2>
                <p className='mt-1 text-sm leading-relaxed text-[var(--text-muted)]'>
                  Secrets are encrypted with AES-256-GCM and a key derived from
                  your passphrase. The key stays in memory only while the vault
                  is unlocked.
                </p>
                <div className='mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[var(--text-muted)]'>
                  <span className='inline-flex items-center gap-2'>
                    <Shield size={15} className='text-[var(--primary)]' />
                    AES-256-GCM
                  </span>
                  <span className='inline-flex items-center gap-2'>
                    <Fingerprint size={15} className='text-[var(--primary)]' />
                    PBKDF2 · 310,000 iterations
                  </span>
                  <span className='inline-flex items-center gap-2'>
                    <Clock3 size={15} className='text-[var(--primary)]' />
                    Auto-lock after 15 min
                  </span>
                </div>
              </div>
            </article>

            <article className='flex items-start gap-4 rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] p-5 sm:p-6'>
              <span className='grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--surface-subtle)] text-[var(--secondary)]'>
                <Database size={21} />
              </span>
              <div>
                <h2 className='text-base font-semibold text-[var(--text-primary)]'>
                  Project storage
                </h2>
                <p className='mt-1 text-sm leading-relaxed text-[var(--text-muted)]'>
                  Each project independently uses Local, Storage vault, or
                  Hybrid storage. Project data is encrypted before it is written
                  to its selected destination.
                </p>
                <p className='mt-3 break-all text-sm font-medium text-[var(--text-primary)]'>
                  {accountEmail ?? vaultEmail ?? 'No account profile'}
                </p>
              </div>
            </article>

            <article className='flex flex-wrap items-start gap-4 rounded-2xl border border-[var(--danger-border)] bg-[var(--surface)] p-5 sm:flex-nowrap sm:items-center sm:p-6'>
              <span className='grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--danger-soft)] text-[var(--danger)]'>
                <Trash2 size={21} />
              </span>
              <div className='min-w-0 flex-1'>
                <h2 className='text-base font-semibold text-[var(--text-primary)]'>
                  Delete local vault
                </h2>
                <p className='mt-1 text-sm leading-relaxed text-[var(--text-muted)]'>
                  Permanently remove this encrypted vault and all its projects
                  from this device.
                </p>
              </div>
              <button
                type='button'
                className='min-h-10 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 text-sm font-semibold text-[var(--danger)] transition-colors hover:opacity-80'
                onClick={onDeleteVault}
              >
                Delete vault
              </button>
            </article>
          </div>
        )}
      </div>
    </section>
  )
}
