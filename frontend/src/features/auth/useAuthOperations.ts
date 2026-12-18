import type { Dispatch, FormEvent, SetStateAction } from 'react'
import {
  acceptWorkspaceInvitation,
  changeAccountPassword,
  confirmVaultPassphraseReset,
  getCloudProjectVaults,
  getProfile,
  loginAccount,
  registerAccount,
  resendAccountVerification,
  requestVaultPassphraseReset,
  saveCloudVault,
  verifyAccountEmail,
  type WorkspaceRole,
} from '../shared/api'
import {
  clearVaultFolderSelections,
  chooseVaultDirectory,
  createVaultMaterial,
  encryptVault,
  getVaultDirectory,
  hasVault,
  persistVaultEnvelope,
  removeVault,
  unlockSharedProjectEnvelope,
  type VaultDirectoryHandle,
  type VaultEnvelope,
  type VaultSnapshot,
} from '../vault/vault'
import { unlockVaultForAccount } from '../vault/unlockVaultForAccount'
import {
  PENDING_PROJECT_SHARE_STORAGE_KEY,
  PENDING_WORKSPACE_INVITATION_STORAGE_KEY,
  savePendingProjectShare,
  type Screen,
} from '../shared/app-routing'
import type { useAuthState } from './useAuthState'

interface AuthOperationsOptions {
  auth: ReturnType<typeof useAuthState>
  setBusy: Dispatch<SetStateAction<boolean>>
  setError: Dispatch<SetStateAction<string>>
  setSnapshot: Dispatch<SetStateAction<VaultSnapshot | null>>
  setVaultKey: Dispatch<SetStateAction<CryptoKey | null>>
  setVaultSalt: Dispatch<SetStateAction<string | null>>
  setActiveProjectId: Dispatch<SetStateAction<string>>
  setProjectDirectoryHandle: Dispatch<SetStateAction<VaultDirectoryHandle | null>>
  navigate: (nextScreen: Screen) => void
  notify: (message: string) => void
  refreshWorkspace: (
    token: string,
    role?: WorkspaceRole | null,
  ) => Promise<void>
}

export function useAuthOperations({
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
}: AuthOperationsOptions) {
  const handleChooseDirectory = async () => {
    auth.setDirectoryError('')
    try {
      auth.setDirectoryHandle(await chooseVaultDirectory())
    } catch (cause) {
      auth.setDirectoryError(
        cause instanceof Error
          ? cause.message
          : 'Could not access the selected folder.',
      )
    }
  }

  const handleRegistration = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (auth.inviteCode.trim() && !auth.invitedEmail) {
      setError(
        auth.invitationLookupError || 'Wait while the invitation is verified.',
      )
      return
    }
    if (auth.accountPassword.length < 12) {
      setError('Use at least 12 characters for your account password.')
      return
    }
    if (auth.accountPassword !== auth.confirmAccountPassword) {
      setError('The account passwords do not match.')
      return
    }
    setBusy(true)
    try {
      const registration = await registerAccount({
        password: auth.accountPassword,
        ...(auth.inviteCode.trim()
          ? { inviteCode: auth.inviteCode.trim() }
          : { email: auth.email }),
      })
      auth.setPendingProjectShare(savePendingProjectShare())
      auth.setEmail(registration.email)
      auth.setAccountPassword('')
      auth.setConfirmAccountPassword('')
      auth.setInviteCode('')
      sessionStorage.removeItem(PENDING_WORKSPACE_INVITATION_STORAGE_KEY)
      localStorage.removeItem(PENDING_WORKSPACE_INVITATION_STORAGE_KEY)
      auth.setInvitedEmail(null)
      auth.setInvitationLookupError('')
      auth.setVerificationToken('')
      auth.setEmailVerificationComplete(false)
      auth.setVerificationEmailSent(registration.verificationEmailSent)
      navigate(
        registration.emailVerificationRequired ? 'verify-email' : 'login',
      )
      if (registration.emailVerificationRequired) {
        notify(
          registration.verificationEmailSent
            ? 'Verify your email address before signing in.'
            : 'Account created, but the verification email was not sent. Request a fresh link.',
        )
      } else {
        notify('Account created. Sign in to continue.')
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not finish account registration.',
      )
    } finally {
      setBusy(false)
    }
  }

  const handleVaultSetup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (auth.passphrase.length < 12) {
      setError(
        'Use at least 12 characters for your separate vault passphrase.',
      )
      return
    }
    if (auth.passphrase !== auth.confirmPassphrase) {
      setError('The vault passphrases do not match.')
      return
    }
    if (!auth.profile || !auth.accessToken) {
      setError('Your account session has expired. Sign in again.')
      return
    }
    setBusy(true)
    try {
      const material = await createVaultMaterial(
        auth.passphrase,
        auth.profile.email,
      )
      let nextSnapshot = material.snapshot
      const pendingShare =
        savePendingProjectShare() ?? auth.pendingProjectShare
      if (pendingShare) {
        const remote = await getCloudProjectVaults(auth.accessToken)
        const sharedProject = remote.projects.find(
          (project) =>
            project.projectId === pendingShare.projectId && project.shared,
        )
        if (!sharedProject) {
          throw new Error(
            'The invited project is not available yet. Try again after the invitation is accepted.',
          )
        }
        const decrypted = await unlockSharedProjectEnvelope(
          pendingShare.projectKey,
          sharedProject.envelope,
        )
        const project = decrypted.projects.find(
          (entry) => entry.id === pendingShare.projectId,
        )
        if (!project) {
          throw new Error(
            'The invited project data does not match the invitation link.',
          )
        }
        nextSnapshot = {
          email: auth.profile.email,
          projects: [
            {
              ...project,
              ownerId: project.ownerId ?? auth.profile.id,
              storageMode: 'cloud',
              sharedProject: true,
              sharedProjectKey: pendingShare.projectKey,
            },
          ],
        }
      }
      const envelope: VaultEnvelope = {
        ...(await encryptVault(nextSnapshot, material.key, material.salt)),
        updatedAt: new Date().toISOString(),
      }
      await persistVaultEnvelope(envelope, { writeIndexedDb: true })
      if (auth.profile.storageMode !== 'local') {
        await saveCloudVault(auth.accessToken, envelope)
      }
      if (pendingShare) {
        sessionStorage.removeItem(PENDING_PROJECT_SHARE_STORAGE_KEY)
        localStorage.removeItem(PENDING_PROJECT_SHARE_STORAGE_KEY)
        auth.setPendingProjectShare(null)
      }
      setSnapshot(nextSnapshot)
      setVaultKey(material.key)
      setVaultSalt(material.salt)
      auth.setVaultAvailable(true)
      auth.setPassphrase('')
      auth.setConfirmPassphrase('')
      auth.setShowPassphrase(false)
      auth.setShowConfirmPassphrase(false)
      navigate('app')
      notify('Your encrypted vault is ready.')
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not set up your encrypted vault.',
      )
    } finally {
      setBusy(false)
    }
  }

  const handleAccountLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      auth.setPendingProjectShare(savePendingProjectShare())
      const session = await loginAccount({
        email: auth.email,
        password: auth.accountPassword,
      })
      sessionStorage.setItem('devvault-access-token', session.accessToken)
      auth.setAccessToken(session.accessToken)
      let signedInUser = session.user
      let invitationAccepted = false
      let invitationError = ''
      if (auth.inviteCode.trim()) {
        try {
          await acceptWorkspaceInvitation(
            session.accessToken,
            auth.inviteCode.trim(),
          )
          signedInUser = await getProfile(session.accessToken)
          auth.setInviteCode('')
          sessionStorage.removeItem(PENDING_WORKSPACE_INVITATION_STORAGE_KEY)
          localStorage.removeItem(PENDING_WORKSPACE_INVITATION_STORAGE_KEY)
          invitationAccepted = true
        } catch (cause) {
          invitationError =
            cause instanceof Error
              ? cause.message
              : 'Could not accept this invitation.'
        }
      }
      auth.setProfile(signedInUser)
      auth.setAccountPassword('')
      auth.setPassphrase('')
      auth.setDirectoryHandle((await getVaultDirectory()) ?? null)
      if (signedInUser.role === 'system_admin') {
        navigate('app')
      } else {
        const [localVaultExists, remoteVault] = await Promise.all([
          hasVault(),
          getCloudProjectVaults(session.accessToken),
        ])
        const existingVault =
          localVaultExists ||
          remoteVault.legacyEnvelope !== null ||
          remoteVault.projects.some((project) => !project.shared)
        navigate(existingVault ? 'unlock' : 'vault-setup')
      }
      if (invitationError) {
        setError(
          `Signed in, but the invitation could not be accepted: ${invitationError}`,
        )
      } else if (invitationAccepted) {
        notify('Project invitation accepted. The shared project is ready.')
      }
      void refreshWorkspace(session.accessToken, signedInUser.workspaceRole)
    } catch (cause) {
      if (
        cause instanceof Error &&
        cause.message.toLowerCase().includes('verify your email')
      ) {
        auth.setAccountPassword('')
        auth.setVerificationToken('')
        auth.setEmailVerificationComplete(false)
        auth.setVerificationEmailSent(false)
        navigate('verify-email')
        return
      }
      setError(cause instanceof Error ? cause.message : 'Could not sign in.')
    } finally {
      setBusy(false)
    }
  }

  const handleVerifyEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!auth.verificationToken) {
      setError('Open the verification link from your email to continue.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await verifyAccountEmail(auth.verificationToken)
      auth.setVerificationToken('')
      auth.setEmailVerificationComplete(true)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not verify this email address.',
      )
    } finally {
      setBusy(false)
    }
  }

  const handleResendEmailVerification = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await resendAccountVerification(auth.email)
      auth.setVerificationEmailSent(true)
      auth.setEmailVerificationComplete(false)
      auth.setVerificationToken('')
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not request a verification email.',
      )
    } finally {
      setBusy(false)
    }
  }

  const handleAdminPasswordChange = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()
    setError('')
    if (auth.adminNewPassword.length < 12) {
      setError('Use at least 12 characters for the new account password.')
      return
    }
    if (auth.adminNewPassword !== auth.adminConfirmPassword) {
      setError('The new passwords do not match.')
      return
    }
    if (!auth.accessToken) {
      setError('Your admin session has expired. Sign in again.')
      return
    }
    setBusy(true)
    try {
      await changeAccountPassword(
        auth.accessToken,
        auth.adminCurrentPassword,
        auth.adminNewPassword,
      )
      auth.setProfile((current) =>
        current ? { ...current, mustChangePassword: false } : current,
      )
      auth.setAdminCurrentPassword('')
      auth.setAdminNewPassword('')
      auth.setAdminConfirmPassword('')
      notify('System admin password updated.')
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not change the system admin password.',
      )
    } finally {
      setBusy(false)
    }
  }

  const handleUnlock = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { vault, pendingShareConsumed } = await unlockVaultForAccount({
        passphrase: auth.passphrase,
        profile: auth.profile,
        accessToken: auth.accessToken,
        directoryHandle: auth.directoryHandle,
        legacyLocalUnlock: auth.legacyLocalUnlock,
        pendingProjectShare: auth.pendingProjectShare,
      })
      if (pendingShareConsumed) auth.setPendingProjectShare(null)
      setSnapshot(vault.snapshot)
      setVaultKey(vault.key)
      setVaultSalt(vault.salt)
      auth.setVaultAvailable(true)
      auth.setPassphrase('')
      auth.setConfirmPassphrase('')
      auth.setShowPassphrase(false)
      auth.setShowConfirmPassphrase(false)
      setActiveProjectId(vault.snapshot.projects[0]?.id ?? '')
      navigate('app')
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not unlock the local vault.',
      )
    } finally {
      setBusy(false)
    }
  }

  const handleRequestVaultReset = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()
    if (!auth.accessToken) {
      auth.setVaultResetError(
        'Sign in to your account before requesting a vault reset.',
      )
      return
    }
    if (!auth.accountPassword) {
      auth.setVaultResetError(
        'Enter your account password to verify this request.',
      )
      return
    }
    auth.setVaultResetBusy(true)
    auth.setVaultResetError('')
    try {
      const challenge = await requestVaultPassphraseReset(
        auth.accessToken,
        auth.accountPassword,
      )
      auth.setVaultResetChallenge(challenge)
      auth.setAccountPassword('')
      auth.setVaultResetCode('')
    } catch (cause) {
      auth.setVaultResetError(
        cause instanceof Error
          ? cause.message
          : 'Could not request a vault reset.',
      )
    } finally {
      auth.setVaultResetBusy(false)
    }
  }

  const handleCompleteVaultReset = async () => {
    auth.setVaultResetBusy(true)
    auth.setVaultResetError('')
    try {
      await removeVault()
      await clearVaultFolderSelections()
      setSnapshot(null)
      setVaultKey(null)
      setVaultSalt(null)
      auth.setVaultAvailable(false)
      auth.setDirectoryHandle(null)
      setProjectDirectoryHandle(null)
      auth.setPassphrase('')
      auth.setConfirmPassphrase('')
      auth.setVaultResetChallenge(null)
      auth.setVaultResetCode('')
      auth.setVaultResetAuthorized(false)
      auth.setVaultResetOpen(false)
      navigate('vault-setup')
    } catch (cause) {
      auth.setVaultResetError(
        `The server reset is complete, but browser cleanup failed. Retry cleanup before creating a new vault. ${cause instanceof Error ? cause.message : ''}`,
      )
    } finally {
      auth.setVaultResetBusy(false)
    }
  }

  const handleConfirmVaultReset = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()
    if (!auth.accessToken || !auth.vaultResetChallenge) return
    if (!auth.vaultResetAcknowledged) {
      auth.setVaultResetError(
        'Confirm that you understand the reset permanently discards the old vault.',
      )
      return
    }
    if (
      !window.confirm(
        'Permanently discard the old encrypted vault and replace it with a new vault? This cannot be undone.',
      )
    )
      return
    auth.setVaultResetBusy(true)
    auth.setVaultResetError('')
    try {
      await confirmVaultPassphraseReset(
        auth.accessToken,
        auth.vaultResetChallenge.challengeId,
        auth.vaultResetCode,
      )
      auth.setVaultResetAuthorized(true)
      auth.setVaultResetChallenge(null)
      await handleCompleteVaultReset()
    } catch (cause) {
      auth.setVaultResetError(
        cause instanceof Error
          ? cause.message
          : 'Could not complete the vault reset.',
      )
    } finally {
      auth.setVaultResetBusy(false)
    }
  }

  return {
    handleChooseDirectory,
    handleRegistration,
    handleVerifyEmail,
    handleResendEmailVerification,
    handleVaultSetup,
    handleAccountLogin,
    handleAdminPasswordChange,
    handleUnlock,
    handleRequestVaultReset,
    handleConfirmVaultReset,
    handleCompleteVaultReset,
  }
}
