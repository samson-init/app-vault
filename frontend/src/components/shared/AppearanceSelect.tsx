import { Moon, Sun } from 'lucide-react'
import type { Appearance } from '../../features/shared/useAppearance'

interface AppearanceSelectProps {
  appearance: Appearance
  onChange: (appearance: Appearance) => void
  compact?: boolean
}

export default function AppearanceSelect({
  appearance,
  onChange,
  compact = false,
}: AppearanceSelectProps) {
  return (
    <div
      className='inline-flex items-center gap-1 rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] p-1'
      role='group'
      aria-label='Appearance'
    >
      {([
        { value: 'light', label: 'Light', Icon: Sun },
        { value: 'dark', label: 'Dark', Icon: Moon },
      ] as const).map(({ value, label, Icon }) => (
        <button
          key={value}
          type='button'
          className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
            appearance === value
              ? 'border-[var(--stroke)] bg-[var(--surface)] text-[var(--primary)] shadow-sm'
              : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]'
          } ${compact ? 'size-9 min-h-9 w-9 px-0' : ''}`}
          aria-label={`${label} appearance`}
          aria-pressed={appearance === value}
          title={label}
          onClick={() => onChange(value)}
        >
          <Icon size={16} aria-hidden='true' />
          {!compact && <span>{label}</span>}
        </button>
      ))}
    </div>
  )
}
