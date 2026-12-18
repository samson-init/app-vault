import {
  lazy,
  Suspense,
  type Dispatch,
  type FormEvent,
  type ReactNode,
  type SetStateAction,
} from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Database,
  Eye,
  EyeOff,
  Fingerprint,
  FolderKanban,
  KeyRound,
  LockKeyhole,
  Shield,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { Dialog } from '../shared/app-routing';
import type { StorageMode } from '../shared/api';
import type {
  SecretKind,
  VaultDirectoryHandle,
  VaultEnvironment,
  VaultProject,
  VaultSecret,
  VaultSnapshot,
} from './vault';
import type { ExportFormat } from './vault.utils';
import { makeExport, generateSecret } from './vault.utils';

const InviteToProjectDialog = lazy(
  () => import('../workspace/InviteToProjectDialog'),
);

interface VaultDialogsProps {
  dialog: Dialog;
  setDialog: Dispatch<SetStateAction<Dialog>>;
  error: string;
  setError: Dispatch<SetStateAction<string>>;
  projectName: string;
  setProjectName: Dispatch<SetStateAction<string>>;
  projectDescription: string;
  setProjectDescription: Dispatch<SetStateAction<string>>;
  projectStorageMode: StorageMode;
  setProjectStorageMode: Dispatch<SetStateAction<StorageMode>>;
  projectDirectoryHandle: VaultDirectoryHandle | null;
  setProjectDirectoryHandle: Dispatch<
    SetStateAction<VaultDirectoryHandle | null>
  >;
  directoryError: string;
  setDirectoryError: Dispatch<SetStateAction<string>>;
  onChooseProjectDirectory: () => void;
  onCreateProject: (event: FormEvent<HTMLFormElement>) => void;
  activeProject: VaultProject | null;
  environmentPreset: string;
  setEnvironmentPreset: Dispatch<SetStateAction<string>>;
  environmentName: string;
  setEnvironmentName: Dispatch<SetStateAction<string>>;
  onAddEnvironment: (event: FormEvent<HTMLFormElement>) => void;
  environmentToDelete: VaultEnvironment | null;
  deleteEnvironmentConfirmation: string;
  setDeleteEnvironmentConfirmation: Dispatch<SetStateAction<string>>;
  deleteEnvironmentError: string;
  setDeleteEnvironmentError: Dispatch<SetStateAction<string>>;
  onDeleteEnvironment: (event: FormEvent<HTMLFormElement>) => void;
  secretKind: SecretKind;
  setSecretKind: Dispatch<SetStateAction<SecretKind>>;
  secretName: string;
  setSecretName: Dispatch<SetStateAction<string>>;
  secretValue: string;
  setSecretValue: Dispatch<SetStateAction<string>>;
  showSecretValue: boolean;
  setShowSecretValue: Dispatch<SetStateAction<boolean>>;
  secretUsername: string;
  setSecretUsername: Dispatch<SetStateAction<string>>;
  secretUrl: string;
  setSecretUrl: Dispatch<SetStateAction<string>>;
  secretNotes: string;
  setSecretNotes: Dispatch<SetStateAction<string>>;
  secretExpiry: string;
  setSecretExpiry: Dispatch<SetStateAction<string>>;
  generatedSecret: boolean;
  setGeneratedSecret: Dispatch<SetStateAction<boolean>>;
  saveGeneratedSecret: boolean;
  setSaveGeneratedSecret: Dispatch<SetStateAction<boolean>>;
  editingSecretId: string | null;
  onResetSecretForm: () => void;
  onAddSecret: (event: FormEvent<HTMLFormElement>) => void;
  onCopyToClipboard: (value: string, label: string) => void;
  activeEnvironment: VaultEnvironment | null;
  importText: string;
  setImportText: Dispatch<SetStateAction<string>>;
  onImport: (event: FormEvent<HTMLFormElement>) => void;
  exportFormat: ExportFormat;
  setExportFormat: Dispatch<SetStateAction<ExportFormat>>;
  activeSecrets: VaultSecret[];
  onExport: () => void;
  accessToken: string | null;
  snapshot: VaultSnapshot | null;
  activeProjectId: string;
  workspaceError: string;
  onSharedProject: (project: VaultProject) => Promise<void>;
  onInvitationCreated: () => void;
  featureLoading: ReactNode;
}

const COMMON_ENVIRONMENTS = [
  { id: 'development', name: 'Development' },
  { id: 'staging', name: 'Staging' },
  { id: 'production', name: 'Production' },
];

const formClass = 'grid gap-3';
const labelClass = 'text-sm font-medium text-[var(--text-primary)]';
const fieldClass =
  'min-h-11 w-full rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20';
const primaryButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--page-bg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50';
const secondaryButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] px-4 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-raised)] disabled:cursor-not-allowed disabled:opacity-50';
const actionRowClass =
  'mt-2 flex justify-end gap-2 border-t border-[var(--stroke)] pt-4';
const errorClass =
  'flex items-start gap-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2.5 text-sm leading-relaxed text-[var(--danger)]';
const warningClass =
  'flex items-start gap-2 rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] px-3 py-2.5 text-sm leading-relaxed text-[var(--secondary)]';

export default function VaultDialogs(props: VaultDialogsProps) {
  const {
    dialog,
    setDialog,
    error,
    setError,
    projectName,
    setProjectName,
    projectDescription,
    setProjectDescription,
    projectStorageMode,
    setProjectStorageMode,
    projectDirectoryHandle,
    setProjectDirectoryHandle,
    directoryError,
    setDirectoryError,
    onChooseProjectDirectory,
    onCreateProject,
    activeProject,
    environmentPreset,
    setEnvironmentPreset,
    environmentName,
    setEnvironmentName,
    onAddEnvironment,
    environmentToDelete,
    deleteEnvironmentConfirmation,
    setDeleteEnvironmentConfirmation,
    deleteEnvironmentError,
    setDeleteEnvironmentError,
    onDeleteEnvironment,
    secretKind,
    setSecretKind,
    secretName,
    setSecretName,
    secretValue,
    setSecretValue,
    showSecretValue,
    setShowSecretValue,
    secretUsername,
    setSecretUsername,
    secretUrl,
    setSecretUrl,
    secretNotes,
    setSecretNotes,
    secretExpiry,
    setSecretExpiry,
    generatedSecret,
    setGeneratedSecret,
    saveGeneratedSecret,
    setSaveGeneratedSecret,
    editingSecretId,
    onResetSecretForm,
    onAddSecret,
    onCopyToClipboard,
    activeEnvironment,
    importText,
    setImportText,
    onImport,
    exportFormat,
    setExportFormat,
    activeSecrets,
    onExport,
    accessToken,
    snapshot,
    activeProjectId,
    workspaceError,
    onSharedProject,
    onInvitationCreated,
    featureLoading,
  } = props;

  return (
    <>
      {dialog && (
        <div
          className='fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4 backdrop-blur-md max-[430px]:items-end max-[430px]:p-0'
          role='presentation'
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setDialog(null);
              setError('');
            }
          }}
        >
          <section
            className='max-h-[calc(100dvh-32px)] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] p-5 shadow-2xl sm:p-6 max-[430px]:max-h-[92dvh] max-[430px]:rounded-b-none max-[430px]:rounded-t-2xl max-[430px]:pb-[calc(20px+env(safe-area-inset-bottom))]'
            role='dialog'
            aria-modal='true'
            aria-labelledby='modal-heading'
          >
            <div className='mb-5 flex items-start justify-between gap-4'>
              <div>
                <p className='mb-2 text-xs font-semibold tracking-[0.12em] text-[var(--primary)]'>
                  {dialog === 'project'
                    ? 'NEW PROJECT'
                    : dialog === 'secret'
                      ? 'ADD TO VAULT'
                      : dialog === 'environment'
                        ? 'PROJECT SETUP'
                        : dialog === 'delete-environment'
                          ? 'IRREVERSIBLE ACTION'
                          : dialog === 'import'
                            ? 'BULK IMPORT'
                            : 'EXPORT ENVIRONMENT'}
                </p>
                <h2
                  className='text-xl font-semibold text-[var(--text-primary)]'
                  id='modal-heading'
                >
                  {dialog === 'project'
                    ? 'Create a project'
                    : dialog === 'secret'
                      ? 'Add a secret'
                      : dialog === 'environment'
                        ? 'Add an environment'
                        : dialog === 'delete-environment'
                          ? 'Delete environment'
                          : dialog === 'import'
                            ? 'Import .env variables'
                            : 'Copy environment as'}
                </h2>
              </div>
              <button
                type='button'
                className='grid size-10 shrink-0 place-items-center rounded-lg border border-[var(--stroke)] text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                aria-label='Close dialog'
                onClick={() => {
                  setDialog(null);
                  setError('');
                }}
              >
                <X size={18} />
              </button>
            </div>
            {dialog === 'project' && (
              <form
                className={formClass}
                onSubmit={(event) => void onCreateProject(event)}
              >
                <label className={labelClass} htmlFor='project-name'>
                  Project name
                </label>
                <input
                  className={fieldClass}
                  id='project-name'
                  required
                  autoFocus
                  value={projectName}
                  onChange={(event) => setProjectName(event.target.value)}
                  placeholder='e.g. Atlas API'
                />
                <label className={labelClass} htmlFor='project-description'>
                  Description{' '}
                  <span className='text-xs font-normal text-[var(--text-muted)]'>
                    optional
                  </span>
                </label>
                <textarea
                  className={`${fieldClass} min-h-24 resize-y py-2.5 leading-relaxed`}
                  id='project-description'
                  value={projectDescription}
                  onChange={(event) =>
                    setProjectDescription(event.target.value)
                  }
                  placeholder='What are you building?'
                  rows={3}
                />
                <>
                  <div className='flex items-center justify-between gap-2'>
                    <strong className='text-sm font-semibold text-[var(--text-primary)]'>
                      Project vault storage
                    </strong>
                    <span className='text-xs text-[var(--text-muted)]'>
                      Project creator is the owner
                    </span>
                  </div>
                  <div className='grid grid-cols-1 gap-2 sm:grid-cols-3'>
                    {(
                      [
                        {
                          id: 'local',
                          title: 'Local vault',
                          detail: 'Encrypted file on this device',
                          icon: <Fingerprint size={16} />,
                        },
                        {
                          id: 'cloud',
                          title: 'Storage vault',
                          detail: 'Encrypted account storage',
                          icon: <Database size={16} />,
                        },
                        {
                          id: 'hybrid',
                          title: 'Hybrid',
                          detail: 'Local file + encrypted storage',
                          icon: <Shield size={16} />,
                        },
                      ] as const
                    ).map((option) => (
                      <button
                        type='button'
                        key={option.id}
                        className={`relative flex min-h-24 flex-col items-start gap-2 rounded-xl border p-3 text-left transition-colors ${
                          projectStorageMode === option.id
                            ? 'border-[var(--primary)] bg-[var(--surface-subtle)] text-[var(--primary)] ring-1 ring-[var(--primary)]/30'
                            : 'border-[var(--stroke)] bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]'
                        }`}
                        onClick={() => {
                          setProjectStorageMode(option.id);
                          setDirectoryError('');
                          if (option.id === 'cloud')
                            setProjectDirectoryHandle(null);
                        }}
                      >
                        {option.icon}
                        <span className='flex min-w-0 flex-col gap-1'>
                          <strong className='text-sm font-semibold text-[var(--text-primary)]'>
                            {option.title}
                          </strong>
                          <small className='text-xs leading-relaxed text-[var(--text-muted)]'>
                            {option.detail}
                          </small>
                        </span>
                        {projectStorageMode === option.id && (
                          <Check
                            className='absolute top-3 right-3 text-[var(--primary)]'
                            size={16}
                          />
                        )}
                      </button>
                    ))}
                  </div>
                  {(projectStorageMode === 'local' ||
                    projectStorageMode === 'hybrid') && (
                    <div className='grid grid-cols-1 items-center gap-3 rounded-xl border border-[var(--stroke)] bg-[var(--surface-subtle)] p-3 sm:grid-cols-[1fr_auto]'>
                      <div>
                        <strong className='text-sm font-semibold text-[var(--text-primary)]'>
                          Project folder{' '}
                          <span className='ml-1 text-xs font-medium text-[var(--danger)]'>
                            Required
                          </span>
                        </strong>
                        <small className='mt-1 block text-xs leading-relaxed text-[var(--text-muted)]'>
                          Choose where this project's encrypted file is saved.
                        </small>
                      </div>
                      <button
                        type='button'
                        className={secondaryButtonClass}
                        onClick={() => void onChooseProjectDirectory()}
                      >
                        {projectDirectoryHandle
                          ? 'Change folder'
                          : 'Choose folder'}
                      </button>
                      {projectDirectoryHandle && (
                        <span className='col-span-full flex items-center gap-2 border-t border-[var(--stroke)] pt-2 text-sm text-[var(--text-primary)]'>
                          <FolderKanban size={14} />{' '}
                          {projectDirectoryHandle.name}
                          <Check size={13} />
                        </span>
                      )}
                      <small className='col-span-full text-xs leading-relaxed text-[var(--text-muted)]'>
                        The browser asks for folder permission; websites cannot
                        see the full disk path.
                      </small>
                      {directoryError && (
                        <span
                          role='alert'
                          className='col-span-full text-sm text-[var(--danger)]'
                        >
                          {directoryError}
                        </span>
                      )}
                    </div>
                  )}
                </>
                <p className='-mt-1 text-xs leading-relaxed text-[var(--text-muted)]'>
                  New projects start with no environments. Add common presets or
                  a custom environment when you’re ready.
                </p>
                {error && (
                  <div role='alert' className={errorClass}>
                    <ShieldAlert size={15} />
                    {error}
                  </div>
                )}
                <div className={actionRowClass}>
                  <button
                    type='button'
                    className={secondaryButtonClass}
                    onClick={() => setDialog(null)}
                  >
                    Cancel
                  </button>
                  <button className={primaryButtonClass} type='submit'>
                    Create project <ArrowRight size={16} />
                  </button>
                </div>
              </form>
            )}
            {dialog === 'environment' && (
              <form
                className={formClass}
                onSubmit={(event) => void onAddEnvironment(event)}
              >
                <label className={labelClass} htmlFor='environment-preset'>
                  Environment
                </label>
                <select
                  id='environment-preset'
                  className={fieldClass}
                  autoFocus
                  value={environmentPreset}
                  onChange={(event) => {
                    setEnvironmentPreset(event.target.value);
                    setError('');
                  }}
                >
                  <option value=''>Choose an environment</option>
                  {COMMON_ENVIRONMENTS.map(({ id, name }) => (
                    <option
                      key={id}
                      value={id}
                      disabled={activeProject?.environments.some(
                        (environment) =>
                          environment.name.toLowerCase() === name.toLowerCase(),
                      )}
                    >
                      {name}
                      {activeProject?.environments.some(
                        (environment) =>
                          environment.name.toLowerCase() === name.toLowerCase(),
                      )
                        ? ' (already added)'
                        : ''}
                    </option>
                  ))}
                  <option value='custom'>Custom name</option>
                </select>
                {environmentPreset === 'custom' && (
                  <>
                    <label className={labelClass} htmlFor='environment-name'>
                      Custom environment name
                    </label>
                    <input
                      className={fieldClass}
                      id='environment-name'
                      required
                      autoFocus
                      value={environmentName}
                      onChange={(event) =>
                        setEnvironmentName(event.target.value)
                      }
                      placeholder='e.g. QA, Preview, Local'
                    />
                  </>
                )}
                <p className='-mt-1 text-xs leading-relaxed text-[var(--text-muted)]'>
                  Add only the environments this project needs.
                </p>
                {error && (
                  <div role='alert' className={errorClass}>
                    <ShieldAlert size={15} />
                    {error}
                  </div>
                )}
                <div className={actionRowClass}>
                  <button
                    type='button'
                    className={secondaryButtonClass}
                    onClick={() => setDialog(null)}
                  >
                    Cancel
                  </button>
                  <button className={primaryButtonClass} type='submit'>
                    Add environment <ArrowRight size={16} />
                  </button>
                </div>
              </form>
            )}
            {dialog === 'delete-environment' && environmentToDelete && (
              <form
                className={formClass}
                onSubmit={(event) => void onDeleteEnvironment(event)}
              >
                <p className='text-sm leading-relaxed text-[var(--text-muted)]'>
                  Deleting <strong>{environmentToDelete.name}</strong>{' '}
                  permanently removes all saved credentials and secrets in this
                  environment from the project vault. This cannot be undone.
                </p>
                <div className={warningClass}>
                  <ShieldAlert className='shrink-0' size={16} />
                  <span className='flex min-w-0 flex-col gap-1'>
                    Only workspace owners and admins can delete environments.
                    Type the environment name below to confirm.
                  </span>
                </div>
                <label className={labelClass} htmlFor='delete-environment-name'>
                  Type “{environmentToDelete.name}” to confirm
                </label>
                <input
                  className={fieldClass}
                  id='delete-environment-name'
                  autoComplete='off'
                  autoFocus
                  value={deleteEnvironmentConfirmation}
                  onChange={(event) => {
                    setDeleteEnvironmentConfirmation(event.target.value);
                    setDeleteEnvironmentError('');
                  }}
                />
                {deleteEnvironmentError && (
                  <div role='alert' className={errorClass}>
                    <ShieldAlert size={15} />
                    {deleteEnvironmentError}
                  </div>
                )}
                <div className={actionRowClass}>
                  <button
                    type='button'
                    className={secondaryButtonClass}
                    onClick={() => {
                      setDialog(null);
                      setDeleteEnvironmentConfirmation('');
                      setDeleteEnvironmentError('');
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    className='inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 text-sm font-semibold text-[var(--danger)] transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50'
                    type='submit'
                    disabled={
                      deleteEnvironmentConfirmation !== environmentToDelete.name
                    }
                  >
                    <Trash2 size={15} /> Delete environment
                  </button>
                </div>
              </form>
            )}
            {dialog === 'secret' && (
              <form
                className={formClass}
                onSubmit={(event) => void onAddSecret(event)}
              >
                <div className='grid grid-cols-2 gap-2'>
                  <button
                    type='button'
                    className={
                      secretKind === 'variable'
                        ? 'flex min-h-14 items-center gap-2 rounded-xl border border-[var(--primary)] bg-[var(--surface-subtle)] p-3 text-left text-[var(--primary)] ring-1 ring-[var(--primary)]/30'
                        : 'flex min-h-14 items-center gap-2 rounded-xl border border-[var(--stroke)] bg-[var(--surface)] p-3 text-left text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)]'
                    }
                    onClick={() => setSecretKind('variable')}
                  >
                    <KeyRound size={16} />
                    <span className='flex min-w-0 flex-col gap-1'>
                      <strong className='text-sm font-semibold text-[var(--text-primary)]'>
                        Key / value
                      </strong>
                      <small className='text-xs text-[var(--text-muted)]'>
                        API keys, env vars
                      </small>
                    </span>
                  </button>
                  <button
                    type='button'
                    className={
                      secretKind === 'account'
                        ? 'flex min-h-14 items-center gap-2 rounded-xl border border-[var(--primary)] bg-[var(--surface-subtle)] p-3 text-left text-[var(--primary)] ring-1 ring-[var(--primary)]/30'
                        : 'flex min-h-14 items-center gap-2 rounded-xl border border-[var(--stroke)] bg-[var(--surface)] p-3 text-left text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)]'
                    }
                    onClick={() => setSecretKind('account')}
                  >
                    <Users size={16} />
                    <span className='flex min-w-0 flex-col gap-1'>
                      <strong className='text-sm font-semibold text-[var(--text-primary)]'>
                        Test account
                      </strong>
                      <small className='text-xs text-[var(--text-muted)]'>
                        Login credentials
                      </small>
                    </span>
                  </button>
                </div>
                <label className={labelClass} htmlFor='secret-name'>
                  {secretKind === 'account' ? 'Account label' : 'Key name'}
                </label>
                <input
                  className={fieldClass}
                  id='secret-name'
                  required
                  autoFocus
                  value={secretName}
                  onChange={(event) => setSecretName(event.target.value)}
                  placeholder={
                    secretKind === 'account'
                      ? 'e.g. Admin test user'
                      : 'e.g. STRIPE_SECRET_KEY'
                  }
                />
                {secretKind === 'account' && (
                  <>
                    <label className={labelClass} htmlFor='secret-username'>
                      Username or email
                    </label>
                    <input
                      className={fieldClass}
                      id='secret-username'
                      value={secretUsername}
                      onChange={(event) =>
                        setSecretUsername(event.target.value)
                      }
                      placeholder='test@example.com'
                    />
                    <label className={labelClass} htmlFor='secret-url'>
                      Login URL{' '}
                      <span className='text-xs font-normal text-[var(--text-muted)]'>
                        optional
                      </span>
                    </label>
                    <input
                      className={fieldClass}
                      id='secret-url'
                      type='url'
                      value={secretUrl}
                      onChange={(event) => setSecretUrl(event.target.value)}
                      placeholder='https://app.example.com/login'
                    />
                  </>
                )}
                <label className={labelClass} htmlFor='secret-value'>
                  {secretKind === 'account' ? 'Password' : 'Secret value'}
                </label>
                <div className='flex min-h-12 items-center gap-2 rounded-lg border border-[var(--stroke)] bg-[var(--surface-raised)] px-3 text-[var(--text-primary)] focus-within:border-[var(--focus-ring)] focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/20'>
                  <input
                    className='min-w-0 flex-1 border-0 bg-transparent py-2 font-mono text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]'
                    id='secret-value'
                    required
                    type={showSecretValue ? 'text' : 'password'}
                    autoComplete='off'
                    value={secretValue}
                    onChange={(event) => setSecretValue(event.target.value)}
                    placeholder='Paste or generate a secure value'
                  />
                  <select
                    className='max-w-28 border-0 bg-transparent py-2 text-xs text-[var(--text-primary)] outline-none'
                    aria-label='Generate a secure value'
                    defaultValue=''
                    onChange={(event) => {
                      if (event.target.value) {
                        setSecretValue(
                          generateSecret(
                            event.target.value as
                              | 'password'
                              | 'hex'
                              | 'uuid'
                              | 'jwt',
                          ),
                        );
                        setGeneratedSecret(true);
                        setSaveGeneratedSecret(false);
                        setError('');
                      }
                      event.target.value = '';
                    }}
                  >
                    <option value='' disabled>
                      Generate
                    </option>
                    <option value='password'>Password</option>
                    <option value='hex'>256-bit hex</option>
                    <option value='uuid'>UUID v4</option>
                    <option value='jwt'>JWT secret</option>
                  </select>
                  <button
                    type='button'
                    className='grid size-8 shrink-0 place-items-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                    aria-label={
                      showSecretValue
                        ? 'Hide secret value'
                        : 'Show secret value'
                    }
                    title={
                      showSecretValue
                        ? 'Hide secret value'
                        : 'Show secret value'
                    }
                    onClick={() => setShowSecretValue((visible) => !visible)}
                  >
                    {showSecretValue ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                  <button
                    type='button'
                    className='grid size-8 shrink-0 place-items-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] disabled:opacity-40'
                    aria-label='Copy secret value'
                    title='Copy secret value'
                    disabled={!secretValue}
                    onClick={() =>
                      void onCopyToClipboard(secretValue, 'Secret value')
                    }
                  >
                    <Copy size={15} />
                  </button>
                </div>
                {generatedSecret && (
                  <label className='-mt-1 flex items-start gap-2 text-sm text-[var(--text-primary)]'>
                    <input
                      className='mt-1 size-4 accent-[var(--primary)]'
                      type='checkbox'
                      checked={saveGeneratedSecret}
                      onChange={(event) =>
                        setSaveGeneratedSecret(event.target.checked)
                      }
                    />
                    <span>Save this generated value to DevVault</span>
                  </label>
                )}
                <div className={warningClass}>
                  <ShieldAlert className='shrink-0' size={15} />
                  <span>
                    Generated values stay temporary unless you select “Save this
                    generated value to DevVault” and save the secret. You can
                    copy a value, then discard it. If discarded, it cannot be
                    recovered. Custom generator settings are coming soon.
                  </span>
                </div>
                {secretKind === 'account' && (
                  <>
                    <label className={labelClass} htmlFor='secret-notes'>
                      Notes{' '}
                      <span className='text-xs font-normal text-[var(--text-muted)]'>
                        optional
                      </span>
                    </label>
                    <textarea
                      className={`${fieldClass} min-h-20 resize-y py-2.5 leading-relaxed`}
                      id='secret-notes'
                      rows={2}
                      value={secretNotes}
                      onChange={(event) => setSecretNotes(event.target.value)}
                      placeholder='Anything your team should know'
                    />
                  </>
                )}
                <label className={labelClass} htmlFor='secret-expiry'>
                  Expiration date{' '}
                  <span className='text-xs font-normal text-[var(--text-muted)]'>
                    optional
                  </span>
                </label>
                <input
                  className={fieldClass}
                  id='secret-expiry'
                  type='date'
                  value={secretExpiry}
                  onChange={(event) => setSecretExpiry(event.target.value)}
                />
                {activeEnvironment?.id === 'production' && (
                  <div className={warningClass}>
                    <ShieldAlert className='shrink-0' size={16} />
                    This is a Production secret. Reveal and copy actions will
                    require confirmation.
                  </div>
                )}
                {error && (
                  <div role='alert' className={errorClass}>
                    <ShieldAlert size={15} />
                    {error}
                  </div>
                )}
                <div className={actionRowClass}>
                  <button
                    type='button'
                    className={secondaryButtonClass}
                    onClick={() => {
                      setDialog(null);
                      onResetSecretForm();
                    }}
                  >
                    {generatedSecret && !saveGeneratedSecret
                      ? 'Discard'
                      : 'Cancel'}
                  </button>
                  <button
                    className={primaryButtonClass}
                    type='submit'
                    disabled={generatedSecret && !saveGeneratedSecret}
                  >
                    {editingSecretId ? 'Update secret' : 'Encrypt and save'}{' '}
                    <LockKeyhole size={15} />
                  </button>
                </div>
              </form>
            )}
            {dialog === 'import' && (
              <form
                className={formClass}
                onSubmit={(event) => void onImport(event)}
              >
                <p className='text-sm leading-relaxed text-[var(--text-muted)]'>
                  Paste the contents of a .env file. Comments and blank lines
                  are ignored; existing keys are not overwritten.
                </p>
                <label className={labelClass} htmlFor='env-import'>
                  Environment variables
                </label>
                <textarea
                  id='env-import'
                  className={`${fieldClass} min-h-40 resize-y py-2.5 font-mono text-xs leading-relaxed`}
                  autoFocus
                  required
                  value={importText}
                  onChange={(event) => setImportText(event.target.value)}
                  placeholder={
                    '# API configuration\nAPI_URL=https://api.example.com\nSTRIPE_SECRET_KEY="sk_test_..."'
                  }
                  rows={9}
                />
                {error && (
                  <div role='alert' className={errorClass}>
                    <ShieldAlert size={15} />
                    {error}
                  </div>
                )}
                <div className={actionRowClass}>
                  <button
                    type='button'
                    className={secondaryButtonClass}
                    onClick={() => {
                      setDialog(null);
                      setError('');
                    }}
                  >
                    Cancel
                  </button>
                  <button className={primaryButtonClass} type='submit'>
                    <LockKeyhole size={15} /> Parse and encrypt
                  </button>
                </div>
              </form>
            )}
            {dialog === 'export' && (
              <div className={formClass}>
                <p className='text-sm leading-relaxed text-[var(--text-muted)]'>
                  Copy all key-value secrets in this environment to your
                  clipboard. Test account personas are excluded.
                </p>
                <label className={labelClass} htmlFor='export-format'>
                  Output format
                </label>
                <select
                  id='export-format'
                  className={fieldClass}
                  value={exportFormat}
                  onChange={(event) =>
                    setExportFormat(event.target.value as ExportFormat)
                  }
                >
                  <option value='env'>.env file</option>
                  <option value='json'>JSON object</option>
                  <option value='docker'>Docker -e flags</option>
                </select>
                <div className='max-h-44 overflow-auto rounded-lg border border-[var(--stroke)] bg-[var(--surface-subtle)] p-3'>
                  <code className='font-mono text-xs leading-relaxed text-[var(--text-primary)] [overflow-wrap:anywhere]'>
                    {makeExport(activeSecrets, exportFormat) ||
                      'No key-value secrets to export'}
                  </code>
                </div>
                <div className={actionRowClass}>
                  <button
                    type='button'
                    className={secondaryButtonClass}
                    onClick={() => setDialog(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type='button'
                    className={primaryButtonClass}
                    onClick={onExport}
                  >
                    <Copy size={15} /> Copy to clipboard
                  </button>
                </div>
              </div>
            )}
            {dialog === 'invite' && (
              <Suspense fallback={featureLoading}>
                <InviteToProjectDialog
                  accessToken={accessToken ?? ''}
                  email={snapshot?.email ?? ''}
                  projects={snapshot?.projects ?? []}
                  activeProjectId={activeProjectId}
                  error={workspaceError}
                  onClose={() => setDialog(null)}
                  onProjectShared={onSharedProject}
                  onInvitationCreated={onInvitationCreated}
                  onCopy={(value, label) =>
                    void onCopyToClipboard(value, label)
                  }
                />
              </Suspense>
            )}
          </section>
        </div>
      )}
    </>
  );
}
