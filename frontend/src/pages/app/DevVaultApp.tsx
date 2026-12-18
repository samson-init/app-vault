import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { FormEvent } from 'react';
import {
  Check,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  chooseProjectDirectory,
  removeVault,
  verifyVaultPassphrase,
  type VaultDirectoryHandle,
  type SecretKind,
  type VaultProject,
  type VaultSnapshot,
} from '../../features/vault/vault';
import {
  getProfile,
  type StorageMode,
} from '../../features/shared/api';
import {
  getScreenFromLocation,
  type Dialog,
  type Screen,
  type View,
} from '../../features/shared/app-routing';
import type { ExportFormat } from '../../features/vault/vault.utils';
import SettingsPage from '../settings/SettingsPage';
import type { SettingsTab } from '../settings/SettingsPage';
import AuthScreenRouter from '../auth/AuthScreenRouter';
import AppSidebar from '../../components/shell/AppSidebar';
import AppTopbar from '../../components/shell/AppTopbar';
import AppMobileNav from '../../components/shell/AppMobileNav';
import CommandPalette from '../../features/search/CommandPalette';
import VaultDialogs from '../../features/vault/VaultDialogs';
import VaultPassphraseConfirmationDialog from '../../features/vault/VaultPassphraseConfirmationDialog';
import { useVaultDerivedState } from '../../features/vault/useVaultDerivedState';
import { useProjectOperations } from '../../features/vault/useProjectOperations';
import { useSecretOperations } from '../../features/vault/useSecretOperations';
import { useVaultCommit } from '../../features/vault/useVaultCommit';
import { useAuthState } from '../../features/auth/useAuthState';
import { useAuthOperations } from '../../features/auth/useAuthOperations';
import { useAuthSession } from '../../features/auth/useAuthSession';
import { useSecretSearch } from '../../features/search/useSecretSearch';
import { useWorkspace } from '../../features/workspace/useWorkspace';
import { useAppearance } from '../../features/shared/useAppearance';

const VaultDashboardPage = lazy(() => import('../vault/VaultDashboardPage'));
const AdminConsole = lazy(() => import('../admin/AdminConsole'));
const WorkspaceRoster = lazy(() => import('../workspace/WorkspaceRoster'));
const SharedProjectsPage = lazy(
  () => import('../workspace/SharedProjectsPage'),
);
const featureLoading = (
  <div
    className='flex min-h-dvh flex-col items-center justify-center gap-3 bg-[var(--page-bg)] text-[var(--text-muted)]'
    role='status'
  >
    <p>Loading feature…</p>
  </div>
);

const AUTO_LOCK_MS = 15 * 60 * 1000;

function App() {
  const [screen, setScreen] = useState<Screen>(getScreenFromLocation);
  const { appearance, setAppearance } = useAppearance();
  const auth = useAuthState();
  const [snapshot, setSnapshot] = useState<VaultSnapshot | null>(null);
  const [vaultKey, setVaultKey] = useState<CryptoKey | null>(null);
  const [vaultSalt, setVaultSalt] = useState<string | null>(null);
  const [projectStorageMode, setProjectStorageMode] =
    useState<StorageMode>('local');
  const [projectDirectoryHandle, setProjectDirectoryHandle] =
    useState<VaultDirectoryHandle | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<View>('vault');
  const [settingsInitialTab, setSettingsInitialTab] =
    useState<SettingsTab>('appearance');
  const [activeProjectId, setActiveProjectId] = useState('');
  const [activeEnvironmentId, setActiveEnvironmentId] = useState('development');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [toast, setToast] = useState('');
  const [passphraseConfirmationOpen, setPassphraseConfirmationOpen] =
    useState(false);
  const [passphraseConfirmationPurpose, setPassphraseConfirmationPurpose] =
    useState('');
  const [passphraseConfirmation, setPassphraseConfirmation] = useState('');
  const [passphraseConfirmationError, setPassphraseConfirmationError] =
    useState('');
  const [passphraseConfirmationBusy, setPassphraseConfirmationBusy] =
    useState(false);
  const passphraseConfirmationResolver = useRef<
    ((confirmed: boolean) => void) | null
  >(null);
  const {
    profile,
    setProfile,
    accessToken,
    setVaultAvailable,
    setPassphrase,
    setConfirmPassphrase,
    setShowPassphrase,
    setShowConfirmPassphrase,
    directoryHandle,
    directoryError,
    setDirectoryError,
  } = auth;
  const [visibleSecrets, setVisibleSecrets] = useState<Set<string>>(new Set());
  const [projectName, setProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [environmentName, setEnvironmentName] = useState('');
  const [environmentPreset, setEnvironmentPreset] = useState('');
  const [deleteEnvironmentId, setDeleteEnvironmentId] = useState<string | null>(
    null,
  );
  const [deleteEnvironmentConfirmation, setDeleteEnvironmentConfirmation] =
    useState('');
  const [deleteEnvironmentError, setDeleteEnvironmentError] = useState('');
  const [secretKind, setSecretKind] = useState<SecretKind>('variable');
  const [secretName, setSecretName] = useState('');
  const [secretValue, setSecretValue] = useState('');
  const [showSecretValue, setShowSecretValue] = useState(false);
  const [generatedSecret, setGeneratedSecret] = useState(false);
  const [saveGeneratedSecret, setSaveGeneratedSecret] = useState(false);
  const [secretUsername, setSecretUsername] = useState('');
  const [secretUrl, setSecretUrl] = useState('');
  const [secretNotes, setSecretNotes] = useState('');
  const [secretExpiry, setSecretExpiry] = useState('');
  const [editingSecretId, setEditingSecretId] = useState<string | null>(null);
  const [importText, setImportText] = useState('');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('env');
  const toastTimer = useRef<number | undefined>(undefined);
  const clipboardTimer = useRef<number | undefined>(undefined);
  const {
    details: workspaceDetails,
    error: workspaceError,
    setError: setWorkspaceError,
    refresh: refreshWorkspace,
  } = useWorkspace(accessToken, profile?.workspaceRole ?? null, snapshot);

  const finishPassphraseConfirmation = useCallback((confirmed: boolean) => {
    const resolve = passphraseConfirmationResolver.current;
    passphraseConfirmationResolver.current = null;
    if (!resolve) return;
    setPassphraseConfirmationOpen(false);
    setPassphraseConfirmation('');
    setPassphraseConfirmationError('');
    resolve(confirmed);
  }, []);

  const requestVaultPassphraseConfirmation = useCallback(
    (purpose: string) => {
      if (profile?.role === 'system_admin') return Promise.resolve(true);
      if (passphraseConfirmationResolver.current) {
        passphraseConfirmationResolver.current(false);
      }
      setPassphraseConfirmationPurpose(purpose);
      setPassphraseConfirmation('');
      setPassphraseConfirmationError('');
      setPassphraseConfirmationOpen(true);
      return new Promise<boolean>((resolve) => {
        passphraseConfirmationResolver.current = resolve;
      });
    },
    [profile?.role],
  );

  const handlePassphraseConfirmation = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!vaultKey || !vaultSalt) {
      setPassphraseConfirmationError(
        'The vault is locked. Unlock it again before saving.',
      );
      return;
    }
    setPassphraseConfirmationBusy(true);
    setPassphraseConfirmationError('');
    try {
      const verified = await verifyVaultPassphrase(
        passphraseConfirmation,
        vaultKey,
        vaultSalt,
      );
      if (!verified) {
        setPassphraseConfirmationError(
          'That passphrase does not match this vault. Your changes have not been saved.',
        );
        return;
      }
      finishPassphraseConfirmation(true);
    } catch (cause) {
      setPassphraseConfirmationError(
        cause instanceof Error
          ? cause.message
          : 'Could not verify the vault passphrase.',
      );
    } finally {
      setPassphraseConfirmationBusy(false);
    }
  };

  useEffect(
    () => () => {
      if (passphraseConfirmationResolver.current) {
        finishPassphraseConfirmation(false);
      }
    },
    [finishPassphraseConfirmation],
  );

  const navigate = useCallback((nextScreen: Screen) => {
    const path =
      nextScreen === 'landing'
        ? '/'
        : nextScreen === 'register'
          ? '/register'
          : nextScreen === 'login'
            ? '/login'
            : nextScreen === 'forgot-password'
              ? '/forgot-password'
              : nextScreen === 'reset-password'
                ? '/reset-password'
                : nextScreen === 'verify-email'
                  ? '/verify-email'
                  : nextScreen === 'vault-setup'
                    ? '/vault-setup'
                    : '/app';
    if (window.location.pathname !== path)
      window.history.pushState({ screen: nextScreen }, '', path);
    setScreen(nextScreen);
    setError('');
  }, []);
  useAuthSession({ auth, screen, setError, navigate });

  useEffect(() => {
    const onPopState = () => setScreen(getScreenFromLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const {
    activeProject,
    activeEnvironment,
    environmentToDelete,
    activeSecrets,
    allSecrets,
    missingByEnvironment,
    canCreateProjects,
    canDeleteEnvironment,
    projectCount,
    sharedProjects,
    environmentCount,
    secretCount,
  } = useVaultDerivedState(
    snapshot,
    profile,
    activeProjectId,
    activeEnvironmentId,
    deleteEnvironmentId,
  );

  const notify = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 3500);
  }, []);
  const authOperations = useAuthOperations({
    auth,
    setBusy,
    setError,
    setSnapshot,
    setVaultKey,
    setVaultSalt,
    setActiveProjectId,
    setProjectDirectoryHandle,
    navigate,
    notify,
    refreshWorkspace,
  });
  const lockVault = useCallback(() => {
    finishPassphraseConfirmation(false);
    setSnapshot(null);
    setVaultKey(null);
    setVaultSalt(null);
    setPassphrase('');
    setConfirmPassphrase('');
    setShowPassphrase(false);
    setShowConfirmPassphrase(false);
    setVisibleSecrets(new Set());
    setError('');
    navigate(profile ? 'unlock' : 'login');
  }, [
    navigate,
    profile,
    finishPassphraseConfirmation,
    setConfirmPassphrase,
    setPassphrase,
    setShowConfirmPassphrase,
    setShowPassphrase,
  ]);
  const handleSignOut = useCallback(() => {
    finishPassphraseConfirmation(false);
    setSnapshot(null);
    setVaultKey(null);
    setVaultSalt(null);
    setVaultAvailable(null);
    setProjectDirectoryHandle(null);
    setPassphrase('');
    setConfirmPassphrase('');
    setShowPassphrase(false);
    setShowConfirmPassphrase(false);
    setVisibleSecrets(new Set());
    sessionStorage.removeItem('devvault-access-token');
    auth.setAccessToken(null);
    setProfile(null);
    navigate('login');
  }, [
    auth,
    finishPassphraseConfirmation,
    navigate,
    setConfirmPassphrase,
    setPassphrase,
    setProfile,
    setProjectDirectoryHandle,
    setShowConfirmPassphrase,
    setShowPassphrase,
    setVaultAvailable,
  ]);
  const handleManageAccount = useCallback(() => {
    setSettingsInitialTab('profile');
    setView('settings');
  }, []);

  useEffect(() => {
    if (!snapshot) return;
    let timer = window.setTimeout(lockVault, AUTO_LOCK_MS);
    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(lockVault, AUTO_LOCK_MS);
    };
    window.addEventListener('pointerdown', resetTimer);
    window.addEventListener('keydown', resetTimer);
    window.addEventListener('touchstart', resetTimer);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', resetTimer);
      window.removeEventListener('keydown', resetTimer);
      window.removeEventListener('touchstart', resetTimer);
    };
  }, [snapshot, lockVault]);

  useEffect(
    () => () => {
      window.clearTimeout(toastTimer.current);
      window.clearTimeout(clipboardTimer.current);
    },
    [],
  );

  const commit = useVaultCommit({
    snapshot,
    vaultKey,
    vaultSalt,
    profile,
    accessToken,
    directoryHandle,
    setSnapshot,
    notify,
  })
  const handleChooseProjectDirectory = async () => {
    setDirectoryError('');
    try {
      setProjectDirectoryHandle(await chooseProjectDirectory());
    } catch (cause) {
      setDirectoryError(
        cause instanceof Error
          ? cause.message
          : 'Could not access the selected folder.',
      );
    }
  };

  const projectOperations = useProjectOperations({
    snapshot,
    activeProject,
    environmentToDelete,
    activeEnvironmentId,
    canCreateProjects,
    canDeleteEnvironment,
    projectName,
    projectDescription,
    projectStorageMode,
    projectDirectoryHandle,
    confirmVaultPassphrase: requestVaultPassphraseConfirmation,
    environmentPreset,
    environmentName,
    deleteEnvironmentConfirmation,
    ownerId: profile?.id,
    commit,
    notify,
    setDialog,
    setError,
    setActiveProjectId,
    setActiveEnvironmentId,
    setProjectName,
    setProjectDescription,
    setProjectStorageMode,
    setProjectDirectoryHandle,
    setDirectoryError,
    setEnvironmentName,
    setEnvironmentPreset,
    setDeleteEnvironmentId,
    setDeleteEnvironmentConfirmation,
    setDeleteEnvironmentError,
  });
  const {
    handleCreateProject,
    handleAddEnvironment,
    handleDeleteEnvironment,
    openEnvironmentDialog,
  } = projectOperations;

  const secretOperations = useSecretOperations({
    snapshot,
    activeProject,
    activeEnvironment,
    activeSecrets,
    secretKind,
    secretName,
    secretValue,
    generatedSecret,
    saveGeneratedSecret,
    secretUsername,
    secretUrl,
    secretNotes,
    secretExpiry,
    editingSecretId,
    importText,
    exportFormat,
    clipboardTimer,
    confirmVaultPassphrase: requestVaultPassphraseConfirmation,
    commit,
    notify,
    setDialog,
    setError,
    setSecretKind,
    setSecretName,
    setSecretValue,
    setShowSecretValue,
    setGeneratedSecret,
    setSaveGeneratedSecret,
    setSecretUsername,
    setSecretUrl,
    setSecretNotes,
    setSecretExpiry,
    setEditingSecretId,
    setImportText,
  });
  const {
    handleAddSecret,
    resetSecretForm,
    openSecretDialog,
    handleImport,
    removeSecret,
    copyToClipboard,
    copySecret,
    handleExport,
  } = secretOperations;
  const secretSearch = useSecretSearch({
    allSecrets,
    snapshotAvailable: Boolean(snapshot),
    setDialog,
    setActiveProjectId,
    setActiveEnvironmentId,
    copyToClipboard,
  });
  const {
    open: searchOpen,
    setOpen: setSearchOpen,
    query: searchQuery,
    setQuery: setSearchQuery,
    results: searchResults,
    selectResult: selectSearchResult,
  } = secretSearch;

  const handleSharedProject = async (project: VaultProject) => {
    if (!snapshot)
      throw new Error('Unlock your vault before sharing a project.')
    const next = {
      ...snapshot,
      projects: snapshot.projects.map((current) =>
        current.id === project.id ? project : current,
      ),
    }
    await commit(next)
  }

  const handleInvitationCreated = () => {
    if (accessToken) {
      void refreshWorkspace(accessToken, profile?.workspaceRole)
    }
    notify('Project invitation created. Copy the secure link to share it.')
  }

  const handleDeleteVault = async () => {
    if (
      !window.confirm(
        'Permanently delete this encrypted local vault and all its contents? This cannot be undone.',
      )
    ) {
      return;
    }
    try {
      await removeVault();
      lockVault();
      setVaultAvailable(false);
      setActiveProjectId('');
      notify('Encrypted vault deleted from this device.');
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not delete the local vault.',
      );
    }
  };

  const toggleReveal = (id: string, revealed: boolean) => {
    if (!revealed && activeEnvironment?.id === 'production') {
      if (
        !window.confirm(
          'Reveal a PRODUCTION secret on screen? Make sure your screen is private.',
        )
      )
        return;
    }
    setVisibleSecrets((current) => {
      const next = new Set(current);
      if (revealed) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const workspaceRoster =
    profile?.workspaceRole && accessToken ? (
      <Suspense fallback={featureLoading}>
        <WorkspaceRoster
          accessToken={accessToken}
          members={workspaceDetails?.members ?? []}
          error={workspaceError}
          canManageRoles={
            profile.workspaceRole === 'owner' ||
            profile.workspaceRole === 'admin'
          }
          onRoleUpdated={() =>
            void getProfile(accessToken)
              .then((updatedProfile) => {
                setProfile(updatedProfile);
                return refreshWorkspace(
                  accessToken,
                  updatedProfile.workspaceRole,
                );
              })
              .catch((cause: unknown) => {
                setWorkspaceError(
                  cause instanceof Error
                    ? cause.message
                    : 'Could not refresh the workspace role.',
                );
              })
          }
        />
      </Suspense>
    ) : null;

  return (
    <AuthScreenRouter
      screen={screen}
      hasSnapshot={Boolean(snapshot)}
      auth={auth}
      operations={authOperations}
      busy={busy}
      error={error}
      setError={setError}
      navigate={navigate}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      featureLoading={featureLoading}
    >
      {snapshot ? (
        <div className='flex min-h-dvh bg-[var(--page-bg)]'>
      <AppSidebar
        mode='workspace'
        snapshot={snapshot}
        profile={profile}
        view={view}
        activeProjectId={activeProjectId}
        projectCount={projectCount}
        sharedProjectCount={sharedProjects.length}
        canCreateProjects={canCreateProjects}
        onViewChange={(nextView) => {
          if (nextView === 'settings') setSettingsInitialTab('appearance');
          setView(nextView);
        }}
        onCreateProject={() => setDialog('project')}
        onSelectProject={(projectId) => {
          setActiveProjectId(projectId);
          setView('vault');
        }}
      />

      <main className='min-h-dvh min-w-0 flex-1 pb-[calc(76px+env(safe-area-inset-bottom))] max-[760px]:w-full min-[761px]:pb-0'>
        <AppTopbar
          view={view}
          activeProject={activeProject}
          profile={profile}
          accountEmail={profile?.email ?? snapshot.email}
          onOpenSearch={() => {
            setSearchOpen(true);
            setSearchQuery('');
          }}
          onLock={lockVault}
          onManageAccount={handleManageAccount}
          onSignOut={profile ? handleSignOut : lockVault}
        />

        {view === 'shared' ? (
          <Suspense fallback={featureLoading}>
            <SharedProjectsPage
              projects={sharedProjects}
              onOpenProject={(projectId) => {
                setActiveProjectId(projectId);
                setView('vault');
              }}
            />
          </Suspense>
        ) : view === 'team' ? (
          <section className='mx-auto w-full max-w-[1120px] px-[17px] pt-[26px] pb-[calc(27px+env(safe-area-inset-bottom))] sm:px-[26px] sm:pt-[42px] lg:px-11 lg:pb-[68px]'>
            {workspaceRoster}
          </section>
        ) : view === 'audit' ? (
          <Suspense fallback={featureLoading}>
            <AdminConsole
              accessToken={accessToken ?? ''}
              mode='workspace'
              userLabel={profile?.email ?? snapshot.email}
              currentUserId={profile?.id}
              initialSection='audit'
              appearance={appearance}
              onAppearanceChange={setAppearance}
            />
          </Suspense>
        ) : view === 'settings' ? (
          <SettingsPage
            accountEmail={profile?.email}
            accessToken={accessToken ?? undefined}
            profile={profile}
            vaultEmail={snapshot.email}
            appearance={appearance}
            initialTab={settingsInitialTab}
            onAppearanceChange={setAppearance}
            onDeleteVault={() => void handleDeleteVault()}
          />
        ) : (
          <Suspense fallback={featureLoading}>
            <VaultDashboardPage
              profile={profile}
              activeProject={activeProject}
              activeEnvironment={activeEnvironment}
              activeEnvironmentId={activeEnvironmentId}
              activeSecrets={activeSecrets}
              missingByEnvironment={missingByEnvironment}
              canCreateProjects={canCreateProjects}
              canDeleteEnvironment={canDeleteEnvironment}
              projectCount={projectCount}
              environmentCount={environmentCount}
              secretCount={secretCount}
              workspaceDetails={workspaceDetails}
              workspaceError={workspaceError}
              workspaceRoster={workspaceRoster}
              visibleSecrets={visibleSecrets}
              onSetWorkspaceError={setWorkspaceError}
              onOpenInvite={() => setDialog('invite')}
              onOpenProject={() => setDialog('project')}
              onOpenImport={() => setDialog('import')}
              onOpenSecret={openSecretDialog}
              onOpenExport={(format) => {
                setExportFormat(format)
                setDialog('export')
              }}
              onEnvironmentChange={setActiveEnvironmentId}
              onAddEnvironment={openEnvironmentDialog}
              onDeleteEnvironment={(environmentId) => {
                setDeleteEnvironmentId(environmentId)
                setDeleteEnvironmentConfirmation('')
                setDeleteEnvironmentError('')
                setDialog('delete-environment')
              }}
              onToggleReveal={toggleReveal}
              onCopySecret={copySecret}
              onCopyUsername={(username, secretName) =>
                void copyToClipboard(username, `${secretName} username`)
              }
              onEditSecret={openSecretDialog}
              onRemoveSecret={(secretId) => void removeSecret(secretId)}
            />
          </Suspense>
        )}
        <AppMobileNav
          view={view}
          profile={profile}
          onViewChange={setView}
          onOpenSearch={() => {
            setSearchOpen(true);
            setSearchQuery('');
          }}
        />
      </main>

      <VaultDialogs
        dialog={dialog}
        setDialog={setDialog}
        error={error}
        setError={setError}
        projectName={projectName}
        setProjectName={setProjectName}
        projectDescription={projectDescription}
        setProjectDescription={setProjectDescription}
        projectStorageMode={projectStorageMode}
        setProjectStorageMode={setProjectStorageMode}
        projectDirectoryHandle={projectDirectoryHandle}
        setProjectDirectoryHandle={setProjectDirectoryHandle}
        directoryError={directoryError}
        setDirectoryError={setDirectoryError}
        onChooseProjectDirectory={() => void handleChooseProjectDirectory()}
        onCreateProject={(event) => void handleCreateProject(event)}
        activeProject={activeProject}
        environmentPreset={environmentPreset}
        setEnvironmentPreset={setEnvironmentPreset}
        environmentName={environmentName}
        setEnvironmentName={setEnvironmentName}
        onAddEnvironment={(event) => void handleAddEnvironment(event)}
        environmentToDelete={environmentToDelete}
        deleteEnvironmentConfirmation={deleteEnvironmentConfirmation}
        setDeleteEnvironmentConfirmation={setDeleteEnvironmentConfirmation}
        deleteEnvironmentError={deleteEnvironmentError}
        setDeleteEnvironmentError={setDeleteEnvironmentError}
        onDeleteEnvironment={(event) => void handleDeleteEnvironment(event)}
        secretKind={secretKind}
        setSecretKind={setSecretKind}
        secretName={secretName}
        setSecretName={setSecretName}
        secretValue={secretValue}
        setSecretValue={setSecretValue}
        showSecretValue={showSecretValue}
        setShowSecretValue={setShowSecretValue}
        secretUsername={secretUsername}
        setSecretUsername={setSecretUsername}
        secretUrl={secretUrl}
        setSecretUrl={setSecretUrl}
        secretNotes={secretNotes}
        setSecretNotes={setSecretNotes}
        secretExpiry={secretExpiry}
        setSecretExpiry={setSecretExpiry}
        generatedSecret={generatedSecret}
        setGeneratedSecret={setGeneratedSecret}
        saveGeneratedSecret={saveGeneratedSecret}
        setSaveGeneratedSecret={setSaveGeneratedSecret}
        editingSecretId={editingSecretId}
        onResetSecretForm={resetSecretForm}
        onAddSecret={(event) => void handleAddSecret(event)}
        onCopyToClipboard={(value, label) => void copyToClipboard(value, label)}
        activeEnvironment={activeEnvironment}
        importText={importText}
        setImportText={setImportText}
        onImport={(event) => void handleImport(event)}
        exportFormat={exportFormat}
        setExportFormat={setExportFormat}
        activeSecrets={activeSecrets}
        onExport={handleExport}
        accessToken={accessToken}
        snapshot={snapshot}
        activeProjectId={activeProjectId}
        workspaceError={workspaceError}
        onSharedProject={handleSharedProject}
        onInvitationCreated={handleInvitationCreated}
        featureLoading={featureLoading}
      />
      <VaultPassphraseConfirmationDialog
        open={passphraseConfirmationOpen}
        purpose={passphraseConfirmationPurpose}
        passphrase={passphraseConfirmation}
        busy={passphraseConfirmationBusy}
        error={passphraseConfirmationError}
        onPassphraseChange={setPassphraseConfirmation}
        onSubmit={(event) => void handlePassphraseConfirmation(event)}
        onCancel={() => finishPassphraseConfirmation(false)}
      />
      <CommandPalette
        open={searchOpen}
        query={searchQuery}
        results={searchResults}
        onQueryChange={setSearchQuery}
        onClose={() => setSearchOpen(false)}
        onSelect={(result) => void selectSearchResult(result)}
      />
      {toast && (
        <div
          className='fixed right-3 bottom-[calc(70px+env(safe-area-inset-bottom))] left-3 z-[60] flex max-w-[min(420px,calc(100vw-30px))] items-center justify-start gap-2 rounded-xl border border-[var(--stroke)] bg-[var(--surface)] px-3 py-3 text-sm text-[var(--text-primary)] shadow-xl sm:right-6 sm:bottom-6 sm:left-auto sm:justify-start'
          role='status'
        >
          <span className='grid size-7 shrink-0 place-items-center rounded-lg bg-[var(--primary)] text-[var(--page-bg)]'>
            <Check size={14} />
          </span>
          {toast}
        </div>
      )}
      {error && snapshot && !dialog && (
        <div
          role='alert'
          className='fixed top-[72px] right-3 z-[60] flex max-w-[min(390px,calc(100vw-35px))] items-start gap-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2.5 text-sm leading-relaxed text-[var(--danger)] shadow-xl sm:right-5'
        >
          <ShieldAlert size={15} />
          {error}
          <button
            className='-mt-1 -mr-1 -ml-auto grid size-8 shrink-0 place-items-center rounded-md text-[var(--danger)] transition-colors hover:bg-[var(--danger-soft)]'
            type='button'
            aria-label='Dismiss error'
            onClick={() => setError('')}
          >
            <X size={15} />
          </button>
        </div>
      )}
        </div>
      ) : null}
    </AuthScreenRouter>
  );
}

export default App;
