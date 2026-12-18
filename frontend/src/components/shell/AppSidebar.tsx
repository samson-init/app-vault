import {
  Building2,
  ChevronDown,
  FolderKanban,
  MoreHorizontal,
  Plus,
  Settings2,
  Shield,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { AccountProfile } from '../../features/shared/api';
import type { AdminSection } from '../../features/admin/admin.types';
import type { VaultSnapshot } from '../../features/vault/vault';
import type { View } from '../../features/shared/app-routing';

interface WorkspaceSidebarProps {
  mode?: 'workspace';
  snapshot: VaultSnapshot;
  profile: AccountProfile | null;
  view: View;
  activeProjectId: string;
  projectCount: number;
  sharedProjectCount: number;
  canCreateProjects: boolean;
  onViewChange: (view: View) => void;
  onCreateProject: () => void;
  onSelectProject: (projectId: string) => void;
}

interface SystemSidebarProps {
  mode: 'system';
  section: AdminSection;
  organizationCount: number;
  onSectionChange: (section: AdminSection) => void;
}

type AppSidebarProps = WorkspaceSidebarProps | SystemSidebarProps;

const systemNavigation = [
  { id: 'organizations', label: 'Manage Vault', Icon: Building2 },
  { id: 'access', label: 'System access', Icon: ShieldCheck },
] as const;

const PROJECT_BADGE_CLASSES = [
  'bg-[var(--surface-subtle)] text-[var(--primary)]',
  'bg-[var(--surface-subtle)] text-[var(--secondary)]',
  'bg-[var(--surface-subtle)] text-[var(--tertiary)]',
] as const;

function sidebarNavClass(active: boolean) {
  return `group flex min-h-9 w-full cursor-pointer appearance-none items-center gap-2.5 rounded-lg border-0 bg-transparent px-2.5 text-left text-xs font-medium transition-[background-color,box-shadow,color] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
    active
      ? 'bg-[var(--surface-subtle)] text-[var(--primary)] shadow-sm'
      : 'text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] hover:shadow-sm'
  }`;
}

function BrandMark({
  onClick,
  href = '/',
}: {
  onClick?: () => void;
  href?: string;
}) {
  return (
    <a
      className='flex items-center gap-2.5 font-[Manrope,sans-serif] text-[17px] font-extrabold tracking-[-0.8px] text-[var(--text-primary)] no-underline'
      href={href}
      aria-label='DevVault home'
      onClick={onClick}
    >
      <span className='grid size-7 place-items-center overflow-hidden rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)]'>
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
  );
}

function SystemAdminSidebar({
  section,
  organizationCount,
  onSectionChange,
}: SystemSidebarProps) {
  const renderSystemNavigation = (mobile = false) =>
    systemNavigation.map(({ id, label, Icon }) => {
      const isActive = section === id;
      return (
        <button
          key={id}
          type='button'
          className={`${sidebarNavClass(isActive)} ${
            mobile ? 'min-h-9 w-auto shrink-0 gap-2 px-2.5' : ''
          }`}
          aria-current={isActive ? 'page' : undefined}
          onClick={() => onSectionChange(id)}
        >
          <Icon
            className={
              isActive ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
            }
            size={16}
          />
          <span>{label}</span>
          {id === 'organizations' && (
            <span className='ml-auto rounded-full bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] tabular-nums text-[var(--text-muted)]'>
              {organizationCount}
            </span>
          )}
        </button>
      );
    });

  return (
    <>
      {/* Desktop System Admin Rail */}
      <aside className='sticky top-0 hidden h-dvh w-48 shrink-0 flex-col border-r border-[var(--stroke)] bg-[var(--surface)] px-3 pt-4 pb-3 text-[var(--text-primary)] min-[761px]:flex'>
        <BrandMark />

        <div className='mt-5 mb-5 flex w-full items-center gap-2.5 rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] p-2'>
          <span className='grid size-7 shrink-0 place-items-center rounded-md border border-[var(--stroke)] bg-[var(--secondary)] text-white'>
            <Shield size={15} />
          </span>
          <span className='flex min-w-0 flex-col gap-0.5'>
            <strong className='truncate text-xs font-semibold text-[var(--text-primary)]'>
              System console
            </strong>
            <small className='truncate text-[10px] text-[var(--text-muted)]'>
              Privileged access
            </small>
          </span>
        </div>

        <div className='px-1.5 text-[9px] font-semibold tracking-[0.1em] text-[var(--text-muted)]'>
          ADMINISTRATION
        </div>
        <nav
          className='mt-1.5 grid gap-0.5 overflow-y-auto'
          aria-label='System administration'
        >
          {renderSystemNavigation()}
        </nav>

        <div className='mt-auto grid shrink-0 gap-1.5 border-t border-[var(--stroke)] pt-3'>
          <div className='px-1.5 text-[9px] font-semibold tracking-[0.1em] text-[var(--text-muted)]'>
            ACCOUNT
          </div>
          <button
            type='button'
            className={sidebarNavClass(section === 'settings')}
            aria-current={section === 'settings' ? 'page' : undefined}
            onClick={() => onSectionChange('settings')}
          >
            <Settings2
              className={
                section === 'settings'
                  ? 'text-[var(--primary)]'
                  : 'text-[var(--text-muted)]'
              }
              size={16}
            />
            Settings
          </button>
        </div>
      </aside>

      {/* Mobile System Admin Bar */}
      <div className='sticky top-0 z-30 flex w-full flex-col gap-2 border-b border-[var(--stroke)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text-primary)] min-[761px]:hidden'>
        <div className='flex items-center justify-between gap-3'>
          <BrandMark />
          <span className='inline-flex items-center gap-1.5 rounded-full border border-[var(--stroke)] bg-[var(--surface-raised)] px-2 py-1 text-[11px] text-[var(--text-muted)]'>
            <Shield size={13} className='text-[var(--secondary)]' />
            System console
          </span>
        </div>
        <nav
          className='flex gap-1 overflow-x-auto'
          aria-label='System administration'
        >
          {renderSystemNavigation(true)}
          <button
            type='button'
            className={`${sidebarNavClass(section === 'settings')} min-h-9 w-auto shrink-0 gap-2 px-2.5`}
            aria-current={section === 'settings' ? 'page' : undefined}
            onClick={() => onSectionChange('settings')}
          >
            <Settings2
              className={
                section === 'settings'
                  ? 'text-[var(--primary)]'
                  : 'text-[var(--text-muted)]'
              }
              size={17}
            />
            Settings
          </button>
        </nav>
      </div>
    </>
  );
}

function WorkspaceSidebar({
  snapshot,
  profile,
  view,
  activeProjectId,
  projectCount,
  sharedProjectCount,
  canCreateProjects,
  onViewChange,
  onCreateProject,
  onSelectProject,
}: WorkspaceSidebarProps) {
  const isWorkspaceAdmin =
    profile?.workspaceRole === 'owner' || profile?.workspaceRole === 'admin';
  const avatarInitial = (snapshot.email || profile?.email || 'L')
    .slice(0, 1)
    .toUpperCase();

  return (
    <aside className='sticky top-0 hidden h-dvh w-48 shrink-0 flex-col border-r border-[var(--stroke)] bg-[var(--surface)] px-3 pt-4 pb-3 text-[var(--text-primary)] min-[761px]:flex'>
      <div className='shrink-0'>
        <BrandMark
          href='#'
          onClick={() => {
            onViewChange('vault');
          }}
        />

        <button
          className='mt-5 mb-5 flex w-full items-center gap-2 rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] p-2 text-left transition-colors hover:bg-[var(--surface-subtle)]'
          type='button'
          aria-label='Current local workspace'
        >
          <span className='grid size-7 shrink-0 place-items-center rounded-md bg-[var(--surface-subtle)] text-xs font-bold text-[var(--secondary)]'>
            {avatarInitial}
          </span>
          <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
            <strong className='overflow-hidden text-ellipsis whitespace-nowrap text-[11px] font-semibold text-[var(--text-primary)]'>
              {snapshot.email || 'Local workspace'}
            </strong>
            <small className='text-[10px] text-[var(--text-muted)]'>
              Personal vault
            </small>
          </span>
          <ChevronDown
            className='shrink-0 text-[var(--text-muted)]'
            size={14}
          />
        </button>
      </div>

      <div className='flex min-h-0 flex-1 flex-col overflow-y-auto pr-0.5'>
        <div className='px-1.5 text-[9px] font-semibold tracking-[0.1em] text-[var(--text-muted)]'>
          WORKSPACE
        </div>
        <nav className='mt-1.5 grid gap-0.5' aria-label='Main navigation'>
          <button
            type='button'
            className={sidebarNavClass(view === 'vault')}
            aria-current={view === 'vault' ? 'page' : undefined}
            onClick={() => onViewChange('vault')}
          >
            <FolderKanban
              className={
                view === 'vault'
                  ? 'text-[var(--primary)]'
                  : 'text-[var(--text-muted)]'
              }
              size={16}
            />
            <span>Projects</span>
            <span
              className={`ml-auto rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                view === 'vault'
                  ? 'bg-[var(--primary)] text-[var(--page-bg)]'
                  : 'bg-[var(--primary-soft)] text-[var(--primary)]'
              }`}
            >
              {projectCount}
            </span>
          </button>

          <button
            type='button'
            className={sidebarNavClass(view === 'shared')}
            aria-current={view === 'shared' ? 'page' : undefined}
            onClick={() => onViewChange('shared')}
          >
            <Users
              className={
                view === 'shared'
                  ? 'text-[var(--primary)]'
                  : 'text-[var(--text-muted)]'
              }
              size={16}
            />
            <span>Shared with me</span>
            <span className='ml-auto rounded-full bg-[var(--primary-soft)] px-1.5 py-0.5 text-[10px] tabular-nums text-[var(--primary)]'>
              {sharedProjectCount}
            </span>
          </button>

          {profile?.workspaceRole && (
            <button
              type='button'
              className={sidebarNavClass(view === 'team')}
              aria-current={view === 'team' ? 'page' : undefined}
              onClick={() => onViewChange('team')}
            >
              <Users
                className={
                  view === 'team'
                    ? 'text-[var(--primary)]'
                    : 'text-[var(--text-muted)]'
                }
                size={16}
              />
              <span>Team members</span>
            </button>
          )}
        </nav>

        {isWorkspaceAdmin && (
          <>
            <div className='mt-5 mb-1.5 px-1.5 text-[9px] font-semibold tracking-[0.1em] text-[var(--text-muted)]'>
              ADMINISTRATION
            </div>
            <nav className='grid gap-0.5' aria-label='Workspace administration'>
              <button
                type='button'
                className={sidebarNavClass(view === 'audit')}
                aria-current={view === 'audit' ? 'page' : undefined}
                onClick={() => onViewChange('audit')}
              >
                <Shield
                  className={
                    view === 'audit'
                      ? 'text-[var(--primary)]'
                      : 'text-[var(--text-muted)]'
                  }
                  size={16}
                />
                <span>Audit logs</span>
              </button>
            </nav>
          </>
        )}

        <section className='mt-5 flex min-h-0 flex-1 flex-col border-t border-(--stroke) pt-3'>
          <div className='mb-1.5 flex items-center justify-between px-1.5 text-[9px] font-semibold tracking-[0.1em] text-[var(--text-muted)]'>
            <span>YOUR PROJECTS</span>
            <button
              className='grid size-6 cursor-pointer appearance-none place-items-center rounded-md border-0 bg-transparent text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--primary)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] disabled:cursor-not-allowed disabled:opacity-40'
              type='button'
              aria-label='Create project'
              disabled={!canCreateProjects}
              title={
                canCreateProjects
                  ? 'Create project'
                  : 'Only workspace administrators can create projects'
              }
              onClick={onCreateProject}
            >
              <Plus size={14} />
            </button>
          </div>
          <div className='grid gap-1'>
            {snapshot.projects.map((project, index) => {
              const isSelected = activeProjectId === project.id;
              return (
                <button
                  key={project.id}
                  type='button'
                  className={`group flex min-h-9 w-full cursor-pointer appearance-none items-center gap-2 rounded-lg border-0 bg-transparent px-2 text-left text-xs transition-[background-color,box-shadow,color] ${
                    isSelected
                      ? 'bg-(--surface-subtle) font-medium text-(--text-primary) shadow-sm'
                      : 'text-(--text-primary) hover:bg-(--surface-subtle) hover:shadow-sm'
                  }`}
                  onClick={() => onSelectProject(project.id)}
                >
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-md text-[10px] font-semibold ${
                      PROJECT_BADGE_CLASSES[
                        index % PROJECT_BADGE_CLASSES.length
                      ]
                    }`}
                  >
                    {project.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className='overflow-hidden text-ellipsis whitespace-nowrap'>
                    {project.name}
                  </span>
                  <MoreHorizontal
                    size={15}
                    className='ml-auto shrink-0 text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100'
                  />
                </button>
              );
            })}
            {projectCount === 0 && (
              <p className='px-1.5 text-[11px] leading-relaxed text-[var(--text-muted)]'>
                No projects yet
              </p>
            )}
          </div>
        </section>
      </div>

      <div className='mt-3 grid shrink-0 gap-1.5 pt-3'>
        <div className='px-1.5 text-[9px] font-semibold tracking-[0.1em] text-[var(--text-muted)]'>
          ACCOUNT
        </div>
        <button
          type='button'
          className={sidebarNavClass(view === 'settings')}
          aria-current={view === 'settings' ? 'page' : undefined}
          onClick={() => onViewChange('settings')}
        >
          <Settings2
            className={
              view === 'settings'
                ? 'text-[var(--primary)]'
                : 'text-[var(--text-muted)]'
            }
            size={16}
          />
          Settings
        </button>
      </div>
    </aside>
  );
}

export default function AppSidebar(props: AppSidebarProps) {
  if (props.mode === 'system') {
    return <SystemAdminSidebar {...props} />;
  }

  return <WorkspaceSidebar {...props} />;
}
