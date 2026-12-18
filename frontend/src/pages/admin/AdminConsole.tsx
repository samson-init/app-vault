import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Fingerprint,
  ListFilter,
  RefreshCw,
  Shield,
  ShieldCheck,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  ADMIN_AUDIT_PAGE_SIZE,
  ADMIN_NAV_ITEMS,
  AUDIT_CATEGORIES,
  LOG_RETENTION_OPTIONS,
  MAX_CUSTOM_RETENTION_DAYS,
  MAX_SYSTEM_ADMINISTRATORS,
  WORKSPACE_ADMIN_NAV_ITEMS,
} from '../../features/admin/admin.constants';
import {
  getAuditLogs,
  getLogRetentionPolicy,
  getOrganizationDetails,
  getOrganizations,
  getSystemAdministrators,
  assignSystemAdministrator,
  removeOrganizationMember,
  revokeSystemAdministrator,
  saveLogRetentionPolicy,
  setOrganizationMemberStatus,
  updateOrganizationMemberRole,
} from '../../features/admin/admin.api';
import type {
  AdminOrganization,
  AdminOrganizationDetails,
  AdminSection,
  AuditCategory,
  AuditLogEntry,
  LogRetentionPolicy,
  SystemAdministrator,
} from '../../features/admin/admin.types';
import type { Appearance } from '../../features/shared/useAppearance';
import AppearanceSettingsCard from '../../components/shared/AppearanceSettingsCard';
import ProfileSettingsPanel from '../../components/settings/ProfileSettingsPanel';
import AccountMenu from '../../components/shell/AccountMenu';
import AppSidebar from '../../components/shell/AppSidebar';
import type { AccountProfile } from '../../features/shared/api';

interface AdminConsoleProps {
  accessToken: string;
  mode: 'system' | 'workspace';
  userLabel: string;
  profile?: AccountProfile | null;
  currentUserId?: string;
  onSignOut?: () => void;
  initialSection?: AdminSection;
  appearance: Appearance;
  onAppearanceChange: (appearance: Appearance) => void;
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date);
}

function getErrorMessage(cause: unknown): string {
  return cause instanceof Error
    ? cause.message
    : 'The admin service could not complete this request.';
}

function getStatusClassName(status: string): string {
  const colorClasses =
    status === 'suspended' || status === 'invited'
      ? 'text-[var(--tertiary)]'
      : 'text-[var(--primary)]';

  return `inline-flex rounded-full border border-[var(--stroke)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-medium capitalize ${colorClasses}`;
}

export default function AdminConsole({
  accessToken,
  mode,
  userLabel,
  profile,
  currentUserId,
  onSignOut,
  initialSection,
  appearance,
  onAppearanceChange,
}: AdminConsoleProps) {
  const isSystemAdmin = mode === 'system';
  const sections = isSystemAdmin ? ADMIN_NAV_ITEMS : WORKSPACE_ADMIN_NAV_ITEMS;
  const [section, setSection] = useState<AdminSection>(
    initialSection === 'retention'
      ? isSystemAdmin
        ? 'organizations'
        : 'audit'
      : (initialSection ?? (isSystemAdmin ? 'organizations' : 'audit')),
  );
  const [manageTab, setManageTab] = useState<
    'organizations' | 'audit' | 'retention'
  >(() => {
    if (initialSection === 'retention') return 'retention';
    return isSystemAdmin ? 'organizations' : 'audit';
  });
  const [settingsTab, setSettingsTab] = useState<'appearance' | 'profile'>(
    'appearance',
  );
  const [organizations, setOrganizations] = useState<AdminOrganization[]>([]);
  const [systemAdministrators, setSystemAdministrators] = useState<
    SystemAdministrator[]
  >([]);
  const [administratorEmail, setAdministratorEmail] = useState('');
  const [administratorPassword, setAdministratorPassword] = useState('');
  const [selectedOrganization, setSelectedOrganization] =
    useState<AdminOrganization | null>(null);
  const [auditOrganizationId, setAuditOrganizationId] = useState('');
  const [organizationDetails, setOrganizationDetails] =
    useState<AdminOrganizationDetails | null>(null);
  const [organizationActionPassword, setOrganizationActionPassword] =
    useState('');
  const [organizationActionSaving, setOrganizationActionSaving] =
    useState(false);
  const [organizationReloadKey, setOrganizationReloadKey] = useState(0);
  const [category, setCategory] = useState<AuditCategory>('login');
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [appliedDates, setAppliedDates] = useState<{
    from?: string;
    to?: string;
  }>({});
  const [retention, setRetention] = useState<LogRetentionPolicy | null>(null);
  const [retentionDays, setRetentionDays] = useState<number | 'custom' | ''>(
    '',
  );
  const [customDays, setCustomDays] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [accessSaving, setAccessSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!isSystemAdmin) return;
    let active = true;
    Promise.all([
      getOrganizations(accessToken),
      getSystemAdministrators(accessToken),
    ])
      .then(([organizationResult, administratorResult]) => {
        if (!active) return;
        setOrganizations(organizationResult.items);
        setAuditOrganizationId(
          (current) => current || organizationResult.items[0]?.id || '',
        );
        setSystemAdministrators(administratorResult.items);
        setError('');
      })
      .catch((cause: unknown) => {
        if (active) setError(getErrorMessage(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken, isSystemAdmin]);

  useEffect(() => {
    if (
      !isSystemAdmin ||
      section !== 'organizations' ||
      manageTab !== 'organizations' ||
      !selectedOrganization
    )
      return;
    let active = true;
    getOrganizationDetails(accessToken, selectedOrganization.id)
      .then((details) => {
        if (!active) return;
        setOrganizationDetails(details);
        setOrganizations((current) =>
          current.map((organization) =>
            organization.id === details.organization.id
              ? {
                  ...organization,
                  memberCount: details.organization.memberCount,
                }
              : organization,
          ),
        );
        setError('');
      })
      .catch((cause: unknown) => {
        if (active) setError(getErrorMessage(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    accessToken,
    isSystemAdmin,
    manageTab,
    organizationReloadKey,
    section,
    selectedOrganization,
  ]);

  const isShowingAudit =
    (!isSystemAdmin && section === 'audit' && manageTab === 'audit') ||
    (isSystemAdmin && section === 'organizations' && manageTab === 'audit');
  const isShowingRetention =
    section === 'retention' ||
    (section === 'organizations' &&
      isSystemAdmin &&
      manageTab === 'retention') ||
    (section === 'audit' && !isSystemAdmin && manageTab === 'retention');

  useEffect(() => {
    if (!isShowingAudit || (isSystemAdmin && !auditOrganizationId)) return;
    let active = true;
    getAuditLogs(accessToken, mode, category, {
      ...(isSystemAdmin ? { organizationId: auditOrganizationId } : {}),
      ...appliedDates,
      page,
    })
      .then((result) => {
        if (!active) return;
        setLogs(result.items);
        setLogsTotal(result.total);
      })
      .catch((cause: unknown) => {
        if (active) {
          setLogs([]);
          setLogsTotal(0);
          setError(getErrorMessage(cause));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    accessToken,
    appliedDates,
    auditOrganizationId,
    category,
    isShowingAudit,
    isSystemAdmin,
    mode,
    page,
    reloadKey,
    section,
  ]);

  useEffect(() => {
    if (!isShowingRetention) return;
    let active = true;
    getLogRetentionPolicy(accessToken, mode)
      .then((policy) => {
        if (!active) return;
        setRetention(policy);
        setEnabled(policy.enabled);
        const preset = LOG_RETENTION_OPTIONS.find(
          (option) => option.days === policy.retentionDays,
        );
        setRetentionDays(preset?.days ?? 'custom');
        setCustomDays(preset ? '' : String(policy.retentionDays));
        setError('');
      })
      .catch((cause: unknown) => {
        if (active) setError(getErrorMessage(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken, isShowingRetention, mode]);

  const pageCount = Math.max(1, Math.ceil(logsTotal / ADMIN_AUDIT_PAGE_SIZE));
  const selectedRetentionDays = useMemo(() => {
    if (typeof retentionDays === 'number') return retentionDays;
    if (retentionDays !== 'custom') return 0;
    return Number(customDays);
  }, [customDays, retentionDays]);

  const applyDateFilter = () => {
    if (fromDate && toDate && fromDate > toDate) {
      setError('The start date must be on or before the end date.');
      return;
    }
    setError('');
    setLoading(true);
    setPage(1);
    setReloadKey((current) => current + 1);
    setAppliedDates({
      ...(fromDate
        ? { from: new Date(`${fromDate}T00:00:00`).toISOString() }
        : {}),
      ...(toDate
        ? { to: new Date(`${toDate}T23:59:59.999`).toISOString() }
        : {}),
    });
  };

  const handleSaveRetention = async () => {
    if (!retention) return;
    if (
      !Number.isInteger(selectedRetentionDays) ||
      selectedRetentionDays < 1 ||
      selectedRetentionDays > MAX_CUSTOM_RETENTION_DAYS
    ) {
      setError(
        `Enter a whole number of days between 1 and ${MAX_CUSTOM_RETENTION_DAYS}.`,
      );
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const saved = await saveLogRetentionPolicy(accessToken, mode, {
        enabled,
        retentionDays: selectedRetentionDays,
      });
      setRetention(saved);
      setNotice('Log retention settings saved.');
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const handleAssignAdministrator = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setAccessSaving(true);
    setError('');
    setNotice('');
    try {
      await assignSystemAdministrator(
        accessToken,
        administratorEmail,
        administratorPassword,
      );
      const result = await getSystemAdministrators(accessToken);
      setSystemAdministrators(result.items);
      setAdministratorEmail('');
      setNotice('System administrator access granted.');
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setAdministratorPassword('');
      setAccessSaving(false);
    }
  };

  const handleRevokeAdministrator = async (
    administrator: SystemAdministrator,
  ) => {
    if (!administratorPassword) {
      setError(
        'Enter your current account password to change administrator access.',
      );
      return;
    }
    if (
      !window.confirm(
        `Revoke system administrator access for ${administrator.username}?`,
      )
    )
      return;
    setAccessSaving(true);
    setError('');
    setNotice('');
    try {
      await revokeSystemAdministrator(
        accessToken,
        administrator.userId,
        administratorPassword,
      );
      const result = await getSystemAdministrators(accessToken);
      setSystemAdministrators(result.items);
      setNotice('System administrator access revoked.');
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setAdministratorPassword('');
      setAccessSaving(false);
    }
  };

  const requireOrganizationActionPassword = () => {
    if (organizationActionPassword) return true;
    setError(
      'Enter your current account password to manage organization members.',
    );
    return false;
  };

  const finishOrganizationAction = (message: string) => {
    setOrganizationActionPassword('');
    setNotice(message);
    setLoading(true);
    setOrganizationReloadKey((current) => current + 1);
  };

  const handleMemberStatus = async (
    member: AdminOrganizationDetails['members'][number],
  ) => {
    if (!selectedOrganization || !requireOrganizationActionPassword()) return;
    const status = member.status === 'active' ? 'suspended' : 'active';
    const action = status === 'suspended' ? 'Suspend' : 'Restore';
    if (
      !window.confirm(
        `${action} ${member.displayName || 'this member'} in this organization?`,
      )
    )
      return;
    setOrganizationActionSaving(true);
    setError('');
    setNotice('');
    try {
      await setOrganizationMemberStatus(
        accessToken,
        selectedOrganization.id,
        member.userId,
        status,
        organizationActionPassword,
      );
      finishOrganizationAction(
        status === 'suspended'
          ? 'Member access suspended for this organization.'
          : 'Member access restored.',
      );
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setOrganizationActionSaving(false);
    }
  };

  const handleMemberRole = async (
    userId: string,
    role:
      | 'admin'
      | 'member'
      | 'developer'
      | 'product_owner'
      | 'product_manager',
  ) => {
    if (!selectedOrganization || !requireOrganizationActionPassword()) return;
    setOrganizationActionSaving(true);
    setError('');
    setNotice('');
    try {
      await updateOrganizationMemberRole(
        accessToken,
        selectedOrganization.id,
        userId,
        role,
        organizationActionPassword,
      );
      finishOrganizationAction('Organization member role updated.');
    } catch (cause) {
      setError(getErrorMessage(cause));
      setOrganizationReloadKey((current) => current + 1);
    } finally {
      setOrganizationActionSaving(false);
    }
  };

  const handleMemberRemoval = async (
    member: AdminOrganizationDetails['members'][number],
  ) => {
    if (!selectedOrganization || !requireOrganizationActionPassword()) return;
    if (
      !window.confirm(
        `Remove ${member.displayName || 'this member'} from ${selectedOrganization.name}? Their account will remain active.`,
      )
    )
      return;
    setOrganizationActionSaving(true);
    setError('');
    setNotice('');
    try {
      await removeOrganizationMember(
        accessToken,
        selectedOrganization.id,
        member.userId,
        organizationActionPassword,
      );
      finishOrganizationAction(
        'Member removed from this organization. Their account was not deleted.',
      );
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setOrganizationActionSaving(false);
    }
  };

  const title =
    section === 'settings'
      ? 'Settings'
      : (sections.find((item) => item.id === section)?.label ?? 'Admin');
  const manageTabs: Array<{
    id: 'organizations' | 'audit' | 'retention';
    label: string;
  }> = isSystemAdmin
    ? [
        { id: 'organizations', label: 'Organizations' },
        { id: 'audit', label: 'Audit log' },
        { id: 'retention', label: 'Log retention' },
      ]
    : [
        { id: 'audit', label: 'Audit logs' },
        { id: 'retention', label: 'Log retention' },
      ];

  const content = (
    <div
      className={
        isSystemAdmin
          ? 'mx-auto w-full max-w-[1120px] flex-1 px-10.5 py-10 pb-[45px] max-[760px]:px-4 max-[760px]:py-6 max-[760px]:pb-8'
          : 'mx-auto w-full max-w-[1040px] flex-1 p-0'
      }
    >
      <header className='mb-[26px] flex items-end justify-between gap-[15px] max-[760px]:mb-[19px] max-[760px]:flex-col max-[760px]:items-start max-[760px]:gap-[9px]'>
        <div>
          <p className='mb-2.5 text-[9px] font-bold tracking-[1.2px] text-[var(--text-muted)]'>
            {isSystemAdmin ? 'SYSTEM CONTROL' : 'WORKSPACE CONTROL'}
          </p>
          <h1 className="m-0 font-[Manrope,'DM_Sans',sans-serif] text-[clamp(24px,3vw,31px)] tracking-[-1px] text-[var(--text-primary)] max-[760px]:text-2xl">
            {isSystemAdmin &&
            selectedOrganization &&
            manageTab === 'organizations'
              ? selectedOrganization.name
              : title}
          </h1>
          <p className='mt-[7px] text-[13px] leading-relaxed text-[var(--text-muted)] max-[760px]:max-w-[440px]'>
            {isShowingAudit
              ? 'Review authentication events and user actions. Audit records are read-only.'
              : isShowingRetention
                ? `Configure how long audit logs are retained for this ${isSystemAdmin ? 'system' : 'workspace'}.`
                : section === 'settings'
                  ? 'Manage your administrator profile and appearance.'
                  : section === 'access'
                    ? 'System administrator access is limited and should be granted sparingly.'
                    : selectedOrganization
                      ? 'Review organization membership, access roles, and reported vault usage.'
                      : 'Manage organizations, membership access, and organization audit history.'}
          </p>
        </div>
        {isShowingAudit && (
          <span className='mb-[5px] inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--stroke)] bg-[var(--surface-subtle)] px-2 py-1.5 text-[8px] text-[var(--primary)]'>
            <ShieldCheck size={14} /> Read-only audit trail
          </span>
        )}
      </header>

      {((isSystemAdmin && section === 'organizations') ||
        (!isSystemAdmin && section === 'audit')) && (
        <nav
          className='mb-5 flex w-fit max-w-full gap-1 overflow-x-auto border-b border-[var(--stroke)]'
          role='tablist'
          aria-label={isSystemAdmin ? 'Manage Vault' : 'Audit logs'}
        >
          {manageTabs.map((tab) => (
            <button
              key={tab.id}
              type='button'
              role='tab'
              aria-selected={manageTab === tab.id}
              className={`cursor-pointer min-h-10 shrink-0 appearance-none border-0 border-b-2 bg-transparent px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:shadow-[inset_0_-2px_0_var(--focus-ring)] ${
                manageTab === tab.id
                  ? 'border-b-(--primary) text-(--text-primary)'
                  : 'border-b-transparent text-(--text-muted) hover:text-(--text-primary)'
              }`}
              onClick={() => {
                setManageTab(tab.id);
                setLoading(true);
                if (tab.id === 'organizations') {
                  setLoading(Boolean(selectedOrganization));
                }
                if (tab.id === 'audit') setPage(1);
                setError('');
              }}
            >
              {tab.id === 'organizations' ? (
                <Building2 className='mr-2 inline' size={15} />
              ) : tab.id === 'audit' ? (
                <Activity className='mr-2 inline' size={15} />
              ) : (
                <Clock3 className='mr-2 inline' size={15} />
              )}
              {tab.label}
            </button>
          ))}
        </nav>
      )}

      {isSystemAdmin && section === 'settings' && (
        <div className='max-w-[720px]'>
          <div
            className='mb-5 flex gap-1 border-b border-[var(--stroke)]'
            role='tablist'
            aria-label='Settings sections'
          >
            {(['appearance', 'profile'] as const).map((tab) => (
              <button
                key={tab}
                id={`admin-settings-tab-${tab}`}
                type='button'
                role='tab'
                aria-selected={settingsTab === tab}
                aria-controls={`admin-settings-panel-${tab}`}
                className={`min-h-11 appearance-none border-0 border-b-2 bg-transparent px-4 text-sm font-medium capitalize transition-colors focus-visible:outline-none focus-visible:shadow-[inset_0_-2px_0_var(--focus-ring)] ${
                  settingsTab === tab
                    ? 'border-b-[var(--primary)] text-[var(--text-primary)]'
                    : 'border-b-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                onClick={() => setSettingsTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <div
            id={`admin-settings-panel-${settingsTab}`}
            role='tabpanel'
            aria-labelledby={`admin-settings-tab-${settingsTab}`}
          >
            {settingsTab === 'appearance' ? (
              <AppearanceSettingsCard
                appearance={appearance}
                onAppearanceChange={onAppearanceChange}
              />
            ) : (
              <ProfileSettingsPanel
                profile={profile ?? null}
                accessToken={accessToken}
                email={userLabel}
              />
            )}
          </div>
        </div>
      )}

      {error && (
        <div
          role='alert'
          className='mb-3.5 flex items-start gap-2 rounded-[7px] border border-[var(--danger-border)] bg-[var(--danger-soft)] px-[11px] py-2.5 text-[9px] leading-[1.5] text-[var(--danger)]'
        >
          <Shield size={16} className='shrink-0' />
          {error}
        </div>
      )}
      {notice && (
        <div
          role='status'
          className='mb-3.5 flex items-start gap-2 rounded-[7px] border border-[var(--stroke)] bg-[var(--surface-subtle)] px-[11px] py-2.5 text-[9px] leading-[1.5] text-[var(--primary)]'
        >
          <ShieldCheck size={16} className='shrink-0' />
          {notice}
        </div>
      )}

      {section === 'organizations' &&
        isSystemAdmin &&
        manageTab === 'organizations' &&
        !selectedOrganization && (
          <section className='grid gap-[14px]'>
            <div className='flex items-end justify-between'>
              <div>
                <h2 className='m-0 text-[13px] font-semibold text-[var(--text-primary)]'>
                  Organizations
                </h2>
                <p className='mt-[5px] text-[9px] text-[var(--text-muted)]'>
                  {organizations.length} organizations available
                </p>
              </div>
              <span className='text-[8px] text-[var(--text-muted)]'>
                {loading ? 'Loading…' : 'Live directory'}
              </span>
            </div>
            {organizations.length === 0 && !loading ? (
              <div className='flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-[9px] border border-dashed border-[var(--stroke)] bg-[var(--surface-subtle)] p-5 text-center text-[var(--secondary)]'>
                <Building2 size={22} />
                <strong className='text-[10px] text-[var(--text-primary)]'>
                  No organizations returned
                </strong>
                <span className='text-[9px] text-[var(--text-muted)]'>
                  When organizations are provisioned, they will appear here.
                </span>
              </div>
            ) : (
              <div className='grid gap-2'>
                {organizations.map((organization) => (
                  <button
                    type='button'
                    className='flex min-h-[68px] w-full cursor-pointer items-center gap-3 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] px-[13px] py-[11px] text-left text-[var(--text-muted)] transition-[border-color,background] duration-150 hover:border-[var(--stroke)] hover:bg-[var(--surface-subtle)]'
                    key={organization.id}
                    onClick={() => {
                      setLoading(true);
                      setError('');
                      setSelectedOrganization(organization);
                      setAuditOrganizationId(organization.id);
                      setOrganizationDetails(null);
                    }}
                  >
                    <span className='grid h-[35px] w-[35px] shrink-0 place-items-center rounded-[9px] border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--secondary)]'>
                      <Building2 size={18} />
                    </span>
                    <span className='flex min-w-0 flex-1 flex-col gap-1'>
                      <strong className='text-[10px] font-semibold text-[var(--text-primary)]'>
                        {organization.name}
                      </strong>
                      <small className='text-[8px] text-[var(--text-muted)]'>
                        {organization.memberCount} members · Added{' '}
                        {formatDate(organization.createdAt)}
                      </small>
                    </span>
                    <span className={getStatusClassName(organization.status)}>
                      {organization.status}
                    </span>
                    <ChevronRight size={17} aria-hidden='true' />
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

      {section === 'organizations' &&
        isSystemAdmin &&
        manageTab === 'organizations' &&
        selectedOrganization && (
          <section className='grid gap-5'>
            <button
              type='button'
              className='inline-flex min-h-9 w-fit cursor-pointer items-center gap-2 rounded-lg px-2 text-sm font-medium text-[var(--secondary)] transition-colors hover:bg-[var(--surface-subtle)]'
              onClick={() => {
                setSelectedOrganization(null);
                setOrganizationDetails(null);
                setOrganizationActionPassword('');
                setError('');
                setNotice('');
              }}
            >
              <ArrowLeft size={15} /> All organizations
            </button>
            {organizationDetails ? (
              <>
                <div
                  className='grid grid-cols-2 gap-2 sm:grid-cols-5'
                  aria-label='Organization overview'
                >
                  {[
                    {
                      label: 'Administrators',
                      value: organizationDetails.counts.administrators,
                    },
                    {
                      label: 'Members',
                      value: organizationDetails.counts.members,
                    },
                    {
                      label: 'Developers',
                      value: organizationDetails.counts.developers,
                    },
                    {
                      label: 'Environments',
                      value: organizationDetails.counts.environments,
                    },
                    {
                      label: 'Secrets',
                      value: organizationDetails.counts.secrets,
                    },
                  ].map((metric) => (
                    <article
                      className='grid min-w-0 gap-2 rounded-xl border border-[var(--stroke)] bg-[var(--surface)] p-4 shadow-sm last:col-span-2 sm:last:col-span-1'
                      key={metric.label}
                    >
                      <span className='text-xs font-medium text-[var(--text-muted)]'>
                        {metric.label}
                      </span>
                      <strong className='text-3xl font-semibold tracking-tight text-[var(--text-primary)]'>
                        {metric.value.toLocaleString()}
                      </strong>
                    </article>
                  ))}
                </div>
                <div className='rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] px-4 py-3 text-sm leading-relaxed text-[var(--text-muted)]'>
                  Usage totals are client-reported from unlocked vault snapshots
                  {organizationDetails.metricsUpdatedAt
                    ? ` · Updated ${formatDate(organizationDetails.metricsUpdatedAt)}`
                    : ''}
                  . They are not independently verifiable because vault contents
                  are encrypted client-side.
                </div>
                <div className='mt-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-end'>
                  <div>
                    <h2 className='text-base font-semibold text-[var(--text-primary)]'>
                      Organization members
                    </h2>
                    <p className='mt-1 text-sm leading-relaxed text-[var(--text-muted)]'>
                      Roles, membership status, and join dates. Email addresses
                      are not displayed.
                    </p>
                  </div>
                  <label className='grid min-w-0 gap-1.5 text-sm font-medium text-[var(--text-muted)] sm:min-w-[270px]'>
                    <span>Confirm your password for member changes</span>
                    <input
                      type='password'
                      autoComplete='current-password'
                      value={organizationActionPassword}
                      onChange={(event) =>
                        setOrganizationActionPassword(event.target.value)
                      }
                      disabled={organizationActionSaving}
                      className='min-h-10 rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--focus-ring)] disabled:opacity-50'
                    />
                  </label>
                </div>
                <div className='relative overflow-x-auto rounded-xl border border-[var(--stroke)] bg-[var(--surface)] shadow-sm'>
                  <table className='w-full border-collapse text-left'>
                    <thead>
                      <tr className='bg-[var(--surface-subtle)]'>
                        {['Member', 'Role', 'Status', 'Joined', 'Actions'].map(
                          (heading) => (
                            <th
                              className='h-12 whitespace-nowrap border-b border-[var(--stroke)] px-4 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]'
                              key={heading}
                            >
                              {heading}
                            </th>
                          ),
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {organizationDetails.members.map((member) => {
                        const isOwner = member.role === 'owner';
                        return (
                          <tr
                            className='border-b border-[var(--stroke)] last:border-0'
                            key={member.userId}
                          >
                            <td className='whitespace-nowrap px-4 py-4 text-sm font-medium text-[var(--text-primary)]'>
                              <strong>
                                {member.displayName || 'Unnamed member'}
                              </strong>
                            </td>
                            <td>
                              {isOwner ? (
                                <span className='inline-block rounded-md border border-[var(--stroke)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-medium capitalize text-[var(--secondary)]'>
                                  Owner
                                </span>
                              ) : (
                                <select
                                  aria-label={`Role for ${member.displayName || 'member'}`}
                                  value={member.role}
                                  disabled={organizationActionSaving}
                                  className='min-h-9 min-w-[125px] rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--focus-ring)] disabled:opacity-50'
                                  onChange={(event) =>
                                    handleMemberRole(
                                      member.userId,
                                      event.target.value as
                                        | 'admin'
                                        | 'member'
                                        | 'developer'
                                        | 'product_owner'
                                        | 'product_manager',
                                    )
                                  }
                                >
                                  <option value='admin'>Admin</option>
                                  <option value='member'>Member</option>
                                  <option value='developer'>Developer</option>
                                  <option value='product_owner'>
                                    Product owner
                                  </option>
                                  <option value='product_manager'>
                                    Product manager
                                  </option>
                                </select>
                              )}
                            </td>
                            <td className='whitespace-nowrap px-4 py-4'>
                              <span
                                className={getStatusClassName(member.status)}
                              >
                                {member.status}
                              </span>
                            </td>
                            <td className='whitespace-nowrap px-4 py-4 text-sm text-[var(--text-muted)]'>
                              {formatDate(member.joinedAt)}
                            </td>
                            <td className='whitespace-nowrap px-4 py-4'>
                              {isOwner ? (
                                <span className='text-sm text-[var(--text-muted)]'>
                                  Protected
                                </span>
                              ) : (
                                <div className='flex items-center gap-1.5'>
                                  <button
                                    type='button'
                                    className='inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-50'
                                    disabled={organizationActionSaving}
                                    onClick={() =>
                                      void handleMemberStatus(member)
                                    }
                                  >
                                    {member.status === 'active'
                                      ? 'Suspend'
                                      : 'Restore'}
                                  </button>
                                  <button
                                    type='button'
                                    className='inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 text-xs font-semibold text-[var(--danger)] transition-colors hover:bg-[var(--danger-hover)] disabled:cursor-not-allowed disabled:opacity-50'
                                    disabled={organizationActionSaving}
                                    onClick={() =>
                                      void handleMemberRemoval(member)
                                    }
                                  >
                                    Remove
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      {organizationDetails.members.length === 0 && (
                        <tr>
                          <td
                            className='h-28 text-center text-sm text-[var(--text-muted)]'
                            colSpan={5}
                          >
                            No members are currently associated with this
                            organization.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                  {loading && (
                    <div className='flex min-h-14 items-center justify-center gap-2 text-sm text-[var(--text-muted)]'>
                      <span className='size-4 animate-spin rounded-full border-2 border-[var(--stroke)] border-t-[var(--secondary)]' />{' '}
                      Refreshing organization…
                    </div>
                  )}
                </div>
              </>
            ) : loading ? (
              <div className='flex min-h-14 items-center justify-center gap-2 text-sm text-[var(--text-muted)]'>
                <span className='size-4 animate-spin rounded-full border-2 border-[var(--stroke)] border-t-[var(--secondary)]' />{' '}
                Loading organization details…
              </div>
            ) : (
              <div className='flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-[9px] border border-dashed border-[var(--stroke)] bg-[var(--surface-subtle)] p-5 text-center text-[var(--secondary)]'>
                <Building2 size={22} />
                <strong className='text-[10px] text-[var(--text-primary)]'>
                  Organization details unavailable
                </strong>
                <span className='text-[9px] text-[var(--text-muted)]'>
                  Refresh the page or return to the organization list and try
                  again.
                </span>
              </div>
            )}
          </section>
        )}

      {isShowingAudit && (
        <section className='grid gap-[14px]'>
          <div className='flex items-center justify-between gap-3 max-[760px]:flex-wrap max-[760px]:items-start'>
            {isSystemAdmin && (
              <label className='grid gap-1.5 text-[11px] text-slate-400'>
                <span>Organization</span>
                <select
                  aria-label='Audit log organization'
                  value={auditOrganizationId}
                  className='min-h-8 min-w-[175px] rounded-md border border-slate-700 bg-slate-950 px-2 text-xs text-slate-200'
                  onChange={(event) => {
                    setLoading(true);
                    setAuditOrganizationId(event.target.value);
                    setPage(1);
                  }}
                >
                  {organizations.map((organization) => (
                    <option key={organization.id} value={organization.id}>
                      {organization.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div
              className='flex w-fit max-w-full gap-1 overflow-x-auto border-b border-[var(--stroke)]'
              role='tablist'
              aria-label='Audit log type'
            >
              {AUDIT_CATEGORIES.map((item) => (
                <button
                  type='button'
                  role='tab'
                  aria-selected={category === item.id}
                  className={`inline-flex min-h-10 shrink-0 appearance-none items-center gap-2 border-0 border-b-2 bg-transparent px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:shadow-[inset_0_-2px_0_var(--focus-ring)] ${
                    category === item.id
                      ? 'border-b-[var(--primary)] text-[var(--text-primary)]'
                      : 'border-b-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                  key={item.id}
                  onClick={() => {
                    setLoading(true);
                    if (category === item.id)
                      setReloadKey((current) => current + 1);
                    setCategory(item.id);
                    setPage(1);
                  }}
                >
                  {item.id === 'login' ? (
                    <Fingerprint size={15} />
                  ) : (
                    <Activity size={15} />
                  )}
                  {item.label}
                </button>
              ))}
            </div>
            <button
              type='button'
              className='inline-flex min-h-[31px] cursor-pointer items-center justify-center gap-[7px] rounded-md border border-[var(--stroke)] bg-[var(--surface-subtle)] px-3 text-[9px] font-semibold text-[var(--text-primary)] transition hover:border-[var(--stroke)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50'
              onClick={() => {
                setLoading(true);
                setReloadKey((current) => current + 1);
              }}
              disabled={loading}
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
          <div className='flex items-end gap-[9px] rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] p-[11px] max-[760px]:flex-wrap max-[760px]:items-stretch'>
            <label className='grid flex-1 gap-[5px] text-[8px] text-[var(--text-muted)] max-[760px]:basis-[40%]'>
              <span>From</span>
              <input
                className='min-h-[31px] rounded-[5px] border border-[var(--stroke)] bg-[var(--surface-raised)] px-2 text-[9px] text-[var(--text-primary)] max-[760px]:w-full'
                type='date'
                value={fromDate}
                onChange={(event) => setFromDate(event.target.value)}
              />
            </label>
            <label className='grid flex-1 gap-[5px] text-[8px] text-[var(--text-muted)] max-[760px]:basis-[40%]'>
              <span>To</span>
              <input
                className='min-h-[31px] rounded-[5px] border border-[var(--stroke)] bg-[var(--surface-raised)] px-2 text-[9px] text-[var(--text-primary)] max-[760px]:w-full'
                type='date'
                value={toDate}
                onChange={(event) => setToDate(event.target.value)}
              />
            </label>
            <button
              type='button'
              className='inline-flex min-h-[31px] cursor-pointer items-center justify-center gap-[7px] rounded-md border border-[var(--stroke)] bg-[var(--surface-subtle)] px-3 text-[9px] font-semibold text-[var(--text-primary)] transition hover:border-[var(--stroke)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] max-[760px]:flex-1'
              onClick={applyDateFilter}
            >
              <ListFilter size={14} /> Apply filters
            </button>
            <span className='mb-2 ml-auto font-mono text-[8px] text-[var(--text-muted)] max-[760px]:m-0'>
              {logsTotal} records
            </span>
          </div>
          <div className='relative overflow-x-auto rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)]'>
            <table className='w-full border-collapse text-left whitespace-nowrap max-[760px]:min-w-[800px]'>
              <thead>
                <tr className='bg-[var(--surface-raised)]'>
                  {[
                    'User',
                    'Role',
                    'Action',
                    'IP address',
                    'Device',
                    'Date & time',
                  ].map((heading) => (
                    <th
                      className='h-[37px] border-b border-[var(--stroke)] px-[11px] text-[8px] font-semibold text-[var(--text-muted)]'
                      key={heading}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logs.map((entry) => (
                  <tr
                    className='text-[8px] text-[var(--text-primary)] [&:not(:last-child)>td]:border-b [&:not(:last-child)>td]:border-[var(--stroke)]'
                    key={entry.id}
                  >
                    <td className='px-[11px] py-2.5'>
                      <strong className='block font-semibold text-[var(--text-primary)]'>
                        {entry.username}
                      </strong>
                      {entry.organizationName && (
                        <small className='mt-1 block text-[7px] text-[var(--text-muted)]'>
                          {entry.organizationName}
                        </small>
                      )}
                    </td>
                    <td className='px-2.75 py-2.5'>
                      <span className='inline-block rounded border border-[var(--stroke)] bg-[var(--surface-subtle)] px-1.5 py-[3px] capitalize text-[var(--secondary)]'>
                        {entry.role}
                      </span>
                    </td>
                    <td className='px-2.75 py-2.5'>{entry.action}</td>
                    <td className='px-[11px] py-2.5 font-mono text-[var(--text-muted)]'>
                      {entry.ipAddress}
                    </td>
                    <td className='px-[11px] py-2.5'>{entry.device}</td>
                    <td className='px-[11px] py-2.5'>
                      {formatDate(entry.occurredAt)}
                    </td>
                  </tr>
                ))}
                {!loading && logs.length === 0 && (
                  <tr>
                    <td
                      className='h-28 text-center text-xs text-[var(--text-primary)]'
                      colSpan={6}
                    >
                      No records in this range, or the audit endpoint is not
                      available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            {loading && (
              <div className='flex min-h-14 items-center justify-center gap-2 text-[9px] text-[var(--text-muted)]'>
                <span className='h-[15px] w-[15px] animate-spin rounded-full border-2 border-[var(--stroke)] border-t-[var(--secondary)]' />{' '}
                Loading audit records…
              </div>
            )}
          </div>
          <div className='flex items-center justify-between text-[8px] text-[var(--text-muted)]'>
            <span>
              Page {page} of {pageCount}
            </span>
            <div>
              <button
                type='button'
                className='inline-flex h-[30px] min-w-[30px] cursor-pointer items-center justify-center rounded-md border border-transparent text-[var(--text-muted)] transition hover:border-[var(--stroke)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40'
                aria-label='Previous page'
                disabled={page <= 1 || loading}
                onClick={() => {
                  setLoading(true);
                  setPage((current) => Math.max(1, current - 1));
                }}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type='button'
                className='inline-flex h-[30px] min-w-[30px] cursor-pointer items-center justify-center rounded-md border border-transparent text-[var(--text-muted)] transition hover:border-[var(--stroke)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40'
                aria-label='Next page'
                disabled={page >= pageCount || loading}
                onClick={() => {
                  setLoading(true);
                  setPage((current) => current + 1);
                }}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </section>
      )}

      {isShowingRetention && (
        <section className='grid gap-[14px]'>
          <div className='rounded-[9px] border border-[var(--stroke)] bg-[var(--surface-subtle)] p-[18px]'>
            <div className='flex items-center gap-2.5 border-b border-[var(--stroke)] pb-[15px]'>
              <span className='grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[9px] border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--secondary)]'>
                <Clock3 size={18} />
              </span>
              <div>
                <h2 className='m-0 text-[13px] font-semibold text-[var(--text-primary)]'>
                  Audit log retention
                </h2>
                <p className='mt-[5px] text-[9px] text-[var(--text-muted)]'>
                  Retention applies to login and user activity logs in this{' '}
                  {isSystemAdmin ? 'system' : 'workspace'}.
                </p>
              </div>
            </div>
            {retention ? (
              <>
                <label className='flex cursor-pointer items-center justify-between gap-3 border-b border-[var(--stroke)] py-4'>
                  <span className='grid gap-1'>
                    <strong className='text-[9px] text-[var(--text-primary)]'>
                      Set log retention
                    </strong>
                    <small className='text-[8px] text-[var(--text-muted)]'>
                      Automatically remove logs after the selected period.
                    </small>
                  </span>
                  <input
                    className='h-[18px] w-8 cursor-pointer accent-[#9de0c0]'
                    type='checkbox'
                    checked={enabled}
                    onChange={(event) => setEnabled(event.target.checked)}
                  />
                </label>
                <div className='grid grid-cols-[110px_minmax(150px,230px)_auto] items-center gap-[9px] py-[15px] max-[760px]:grid-cols-1'>
                  <label
                    className='text-[9px] text-[var(--text-muted)]'
                    htmlFor={`retention-duration-${mode}`}
                  >
                    Keep logs for
                  </label>
                  <select
                    className='min-h-[31px] w-full rounded-[5px] border border-[var(--stroke)] bg-[var(--surface-raised)] px-2 text-[9px] text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50'
                    id={`retention-duration-${mode}`}
                    value={retentionDays}
                    onChange={(event) =>
                      setRetentionDays(
                        event.target.value === 'custom'
                          ? 'custom'
                          : Number(event.target.value),
                      )
                    }
                    disabled={!enabled}
                  >
                    {LOG_RETENTION_OPTIONS.map((option) => (
                      <option value={option.days} key={option.days}>
                        {option.label}
                      </option>
                    ))}
                    <option value='custom'>Custom duration</option>
                  </select>
                  {retentionDays === 'custom' && (
                    <div className='flex items-center gap-[7px] text-[8px] text-[var(--text-muted)]'>
                      <input
                        className='min-h-[31px] w-[83px] rounded-[5px] border border-[var(--stroke)] bg-[var(--surface-raised)] px-2 text-[9px] text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50'
                        type='number'
                        min={1}
                        max={MAX_CUSTOM_RETENTION_DAYS}
                        step={1}
                        value={customDays}
                        onChange={(event) => setCustomDays(event.target.value)}
                        disabled={!enabled}
                        aria-label='Custom retention duration in days'
                      />
                      <span>days</span>
                    </div>
                  )}
                  {!enabled && (
                    <small className='col-start-2 text-[8px] text-[var(--text-muted)] max-[760px]:col-auto'>
                      Retention is currently disabled; logs follow the system
                      default policy.
                    </small>
                  )}
                </div>
                <div className='flex items-center justify-between gap-2.5 border-t border-[var(--stroke)] pt-[13px]'>
                  <span className='inline-flex items-center gap-1.5 text-[8px] text-[var(--text-muted)]'>
                    <CalendarDays size={14} />
                    {retention.updatedAt
                      ? `Last updated ${formatDate(retention.updatedAt)}`
                      : 'Policy loaded'}
                  </span>
                  <button
                    type='button'
                    className='inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-[7px] rounded-md border border-[var(--primary)] bg-gradient-to-b from-[var(--primary)] to-[var(--primary)] px-3 text-[10px] font-semibold text-[var(--text-primary)] shadow-[0_3px_12px_#79d7a01a] transition hover:from-[var(--primary)] hover:to-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50'
                    disabled={saving || loading}
                    onClick={() => void handleSaveRetention()}
                  >
                    {saving ? 'Saving…' : 'Save settings'}
                  </button>
                </div>
              </>
            ) : (
              !loading && (
                <div className='flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-[9px] border border-dashed border-[var(--stroke)] bg-[var(--surface-subtle)] p-5 text-center text-[var(--secondary)]'>
                  <Clock3 size={21} />
                  <strong className='text-[10px] text-[var(--text-primary)]'>
                    Retention policy unavailable
                  </strong>
                  <span className='text-[9px] text-[var(--text-muted)]'>
                    The backend must provide a policy before changes can be
                    saved.
                  </span>
                </div>
              )
            )}
            {loading && (
              <div className='flex min-h-14 items-center justify-center gap-2 text-[9px] text-[var(--text-muted)]'>
                <span className='h-[15px] w-[15px] animate-spin rounded-full border-2 border-[var(--stroke)] border-t-[var(--secondary)]' />{' '}
                Loading retention policy…
              </div>
            )}
          </div>
          <p className='m-0 flex items-start gap-[7px] text-[8px] leading-[1.6] text-[var(--tertiary)]'>
            <Shield size={14} className='shrink-0 text-[var(--tertiary)]' />{' '}
            Retention preferences never override legal holds or mandatory
            security audit requirements.
          </p>
        </section>
      )}

      {section === 'access' && isSystemAdmin && (
        <section className='grid gap-[14px]'>
          <div className='flex items-center gap-[11px] rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] p-[14px]'>
            <span className='grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[9px] border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--secondary)]'>
              <ShieldCheck size={18} />
            </span>
            <div className='flex-1'>
              <h2 className='m-0 text-[13px] font-semibold text-[var(--text-primary)]'>
                System administrators
              </h2>
              <p className='mt-[5px] text-[9px] text-[var(--text-muted)]'>
                At most {MAX_SYSTEM_ADMINISTRATORS} system administrator
                accounts may be active.
              </p>
            </div>
            <strong className='font-[Manrope,sans-serif] text-lg text-[var(--secondary)]'>
              {
                systemAdministrators.filter((item) => item.status === 'active')
                  .length
              }
              <small className='text-[11px] text-[var(--secondary)]'>
                {' '}
                / {MAX_SYSTEM_ADMINISTRATORS}
              </small>
            </strong>
          </div>
          <form
            className='mt-4 grid gap-3 rounded-lg border border-slate-700 bg-slate-900/70 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end'
            onSubmit={(event) => void handleAssignAdministrator(event)}
          >
            <label className='grid gap-1.5 text-xs text-slate-300'>
              Administrator account email
              <input
                className='min-h-10 rounded-md border border-slate-600 bg-slate-950 px-3 text-sm text-slate-100 placeholder:text-slate-500'
                type='email'
                autoComplete='email'
                required
                maxLength={320}
                value={administratorEmail}
                onChange={(event) => setAdministratorEmail(event.target.value)}
                placeholder='admin@company.com'
              />
            </label>
            <label className='grid gap-1.5 text-xs text-slate-300'>
              Re-authenticate with your current password
              <input
                className='min-h-10 rounded-md border border-slate-600 bg-slate-950 px-3 text-sm text-slate-100 placeholder:text-slate-500'
                type='password'
                autoComplete='current-password'
                required
                value={administratorPassword}
                onChange={(event) =>
                  setAdministratorPassword(event.target.value)
                }
                placeholder='Current account password'
              />
            </label>
            <button
              className='inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-violet-500 px-4 text-sm font-semibold text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50'
              type='submit'
              disabled={
                accessSaving ||
                loading ||
                systemAdministrators.length >= MAX_SYSTEM_ADMINISTRATORS
              }
            >
              <UserPlus size={15} />
              Grant access
            </button>
          </form>
          <p className='m-0 text-[10px] leading-relaxed text-slate-400'>
            System administrators must be standalone accounts with no workspace
            membership. Use the backend bootstrap command to create a new
            standalone administrator; this form cannot promote a workspace
            member.
          </p>
          <div className='grid overflow-hidden rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)]'>
            {systemAdministrators.map((administrator) => (
              <div
                className='flex min-h-[57px] items-center gap-2.5 border-b border-[var(--stroke)] px-3 py-[9px] last:border-0'
                key={administrator.userId}
              >
                <span className='grid h-[29px] w-[29px] shrink-0 place-items-center rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--text-primary)]'>
                  <Users size={15} />
                </span>
                <span className='flex-1'>
                  <strong className='block text-[9px] text-[var(--text-primary)]'>
                    {administrator.username}
                  </strong>
                  <small className='mt-1 block text-[8px] text-[var(--text-primary)]'>
                    {administrator.status === 'active'
                      ? 'Administrator'
                      : 'Invitation pending'}{' '}
                    · Added {formatDate(administrator.assignedAt)}
                  </small>
                </span>
                <span className={getStatusClassName(administrator.status)}>
                  {administrator.status}
                </span>
                <button
                  className='inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-md border border-rose-900/70 px-3 text-xs font-medium text-rose-300 transition hover:bg-rose-950/60 disabled:cursor-not-allowed disabled:opacity-50'
                  type='button'
                  aria-label={`Revoke access for ${administrator.username}`}
                  title={
                    administrator.userId === currentUserId
                      ? 'Ask another system administrator to revoke your access.'
                      : undefined
                  }
                  disabled={
                    accessSaving ||
                    administrator.status !== 'active' ||
                    administrator.userId === currentUserId
                  }
                  onClick={() => void handleRevokeAdministrator(administrator)}
                >
                  <UserMinus size={14} />
                  Revoke
                </button>
              </div>
            ))}
            {systemAdministrators.length === 0 && !loading && (
              <div className='flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-[9px] border border-dashed border-[var(--stroke)] bg-[var(--surface-subtle)] p-5 text-center text-[var(--secondary)]'>
                <Users size={21} />
                <strong className='text-[10px] text-[var(--text-primary)]'>
                  No administrator records returned
                </strong>
                <span className='text-[9px] text-[var(--text-muted)]'>
                  System administrator roles are managed by the server.
                </span>
              </div>
            )}
          </div>
          {loading && (
            <div className='flex min-h-14 items-center justify-center gap-2 text-[9px] text-[var(--text-muted)]'>
              <span className='h-[15px] w-[15px] animate-spin rounded-full border-2 border-[var(--stroke)] border-t-[var(--secondary)]' />{' '}
              Loading administrator access…
            </div>
          )}
          <p className='m-0 flex items-start gap-[7px] text-[8px] leading-[1.6] text-[var(--tertiary)]'>
            <Shield size={14} className='shrink-0 text-[var(--tertiary)]' /> The
            server must enforce the two-account limit atomically; hiding
            controls in the frontend is not authorization.
          </p>
        </section>
      )}
    </div>
  );

  if (!isSystemAdmin)
    return (
      <div className='px-[38px] pb-12 pt-[30px] max-[760px]:px-4 max-[760px]:pb-[35px] max-[760px]:pt-6'>
        {content}
      </div>
    );

  return (
    <div className='flex min-h-dvh bg-[var(--page-bg)] text-[var(--text-primary)] max-[760px]:flex-col min-[761px]:flex-row'>
      <AppSidebar
        mode='system'
        section={section}
        organizationCount={organizations.length}
        onSectionChange={(nextSection) => {
          setLoading(nextSection !== section);
          setSection(nextSection);
          if (nextSection === 'organizations') {
            setManageTab('organizations');
          }
          if (nextSection === 'settings') setSettingsTab('appearance');
          setError('');
          setNotice('');
        }}
      />
      <main className='flex min-h-dvh min-w-0 flex-1 flex-col'>
        <header className='flex min-h-16 items-center justify-between gap-4 border-b border-[var(--stroke)] bg-[var(--surface)] px-4 text-sm text-[var(--text-muted)] sm:px-7 lg:px-10'>
          <span>
            DevVault <span className='px-2 text-[var(--text-muted)]'>/</span>{' '}
            Administration{' '}
            <span className='px-2 text-[var(--text-muted)]'>/</span> {title}
          </span>
          <div className='flex items-center gap-3'>
            <span className='hidden items-center gap-1.5 text-[var(--secondary)] sm:inline-flex'>
              <ShieldCheck size={14} /> Privileged session
            </span>
            {isSystemAdmin && onSignOut && (
              <AccountMenu
                profile={profile ?? null}
                email={userLabel}
                onManageAccount={() => {
                  setSection('settings');
                  setSettingsTab('profile');
                  setError('');
                  setNotice('');
                }}
                onSignOut={onSignOut}
              />
            )}
          </div>
        </header>
        {content}
        <footer className='flex items-center gap-2 border-t border-[var(--stroke)] px-10 py-4 text-xs text-[var(--text-muted)] max-[760px]:px-4'>
          <Shield size={15} className='text-[var(--secondary)]' />{' '}
          Administrative actions are authenticated and audited by the server.
        </footer>
      </main>
    </div>
  );
}
