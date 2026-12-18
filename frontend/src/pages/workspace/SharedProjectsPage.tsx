import { ArrowRight, Users } from 'lucide-react'
import type { VaultProject } from '../../features/vault/vault'

interface SharedProjectsPageProps {
  projects: VaultProject[]
  onOpenProject: (projectId: string) => void
}

export default function SharedProjectsPage({
  projects,
  onOpenProject,
}: SharedProjectsPageProps) {
  return (
    <section className='mx-auto w-full max-w-[950px] px-[17px] pt-[26px] pb-[calc(27px+env(safe-area-inset-bottom))] sm:px-[26px] sm:pt-[42px] lg:px-11 lg:pb-[68px]'>
      <div className='mb-7 flex items-end justify-between gap-[18px]'>
        <div>
          <p className='mb-2 text-xs font-semibold tracking-[0.12em] text-[var(--primary)]'>COLLABORATION</p>
          <h1 className='font-[Manrope,sans-serif] text-3xl leading-tight font-bold tracking-tight text-[var(--text-primary)]'>Shared with me</h1>
          <p className='mt-2 text-sm leading-relaxed text-[var(--text-muted)]'>
            Encrypted projects you have been invited to work on.
          </p>
        </div>
      </div>
      {projects.length > 0 ? (
        <div className='grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-3'>
          {projects.map((project) => (
            <button
              className='flex min-w-0 items-center gap-3 rounded-xl border border-[var(--stroke)] bg-[var(--surface)] p-4 text-left transition duration-150 hover:-translate-y-0.5 hover:border-[var(--secondary)] hover:shadow-md'
              key={project.id}
              type='button'
              onClick={() => onOpenProject(project.id)}
            >
              <span className='grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--surface-subtle)] text-sm font-bold text-[var(--secondary)]'>
                {project.name.slice(0, 1).toUpperCase()}
              </span>
              <span className='flex min-w-0 flex-1 flex-col gap-[5px]'>
                <strong className='overflow-hidden text-ellipsis whitespace-nowrap text-sm font-semibold text-[var(--text-primary)]'>{project.name}</strong>
                <small className='text-xs text-[var(--text-muted)] capitalize'>
                  {project.environments.length} environments · Shared project
                </small>
              </span>
              <ArrowRight className='text-[var(--text-muted)]' size={16} />
            </button>
          ))}
        </div>
      ) : (
        <div className='mx-auto my-9 grid max-w-[480px] justify-items-center rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] px-7 py-9 text-center'>
          <span className='grid size-12 place-items-center rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--secondary)]'>
            <Users size={23} />
          </span>
          <h2 className='mt-4 mb-2 text-base font-semibold text-[var(--text-primary)]'>No shared projects yet</h2>
          <p className='m-0 max-w-[390px] text-sm leading-relaxed text-[var(--text-muted)]'>
            When a workspace admin invites you to a project, it will appear
            here. Your assigned role controls project creation; all invited
            roles can work with secrets in projects shared with them.
          </p>
        </div>
      )}
    </section>
  )
}
