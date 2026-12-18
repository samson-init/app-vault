import { Sun } from 'lucide-react'
import type { Appearance } from '../../features/shared/useAppearance'
import AppearanceSelect from './AppearanceSelect'

interface AppearanceSettingsCardProps {
  appearance: Appearance
  onAppearanceChange: (appearance: Appearance) => void
}

export default function AppearanceSettingsCard({
  appearance,
  onAppearanceChange,
}: AppearanceSettingsCardProps) {
  return (
    <section
      className='flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] p-5 shadow-sm sm:p-6'
      aria-labelledby='appearance-heading'
    >
      <div className='flex min-w-0 items-center gap-4'>
        <span className='grid size-11 shrink-0 place-items-center rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--primary)]'>
          <Sun size={19} />
        </span>
        <div className='min-w-0'>
          <h2
            className='text-base font-semibold text-[var(--text-primary)]'
            id='appearance-heading'
          >
            Appearance
          </h2>
          <p className='mt-1 text-sm leading-relaxed text-[var(--text-muted)]'>
            Switch between Light and Dark on this device.
          </p>
        </div>
      </div>
      <AppearanceSelect
        appearance={appearance}
        onChange={onAppearanceChange}
      />
    </section>
  )
}
