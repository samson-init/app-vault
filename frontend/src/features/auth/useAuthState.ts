import { useState } from 'react'
import type { AccountProfile } from '../shared/api'
import {
  pendingWorkspaceInvitationFromLocation,
  savePendingProjectShare,
  type PendingProjectShare,
} from '../shared/app-routing'
import type { VaultDirectoryHandle } from '../vault/vault'

export function useAuthState() {
  const [profile, setProfile] = useState<AccountProfile | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    sessionStorage.getItem('devvault-access-token'),
  )
  const [profileCheckAttempt, setProfileCheckAttempt] = useState(0)
  const [profileCheckFailed, setProfileCheckFailed] = useState(false)
  const [vaultAvailable, setVaultAvailable] = useState<boolean | null>(null)
  const [legacyLocalUnlock, setLegacyLocalUnlock] = useState(false)
  const [passphrase, setPassphrase] = useState('')
  const [confirmPassphrase, setConfirmPassphrase] = useState('')
  const [accountPassword, setAccountPassword] = useState('')
  const [confirmAccountPassword, setConfirmAccountPassword] = useState('')
  const [adminCurrentPassword, setAdminCurrentPassword] = useState('')
  const [adminNewPassword, setAdminNewPassword] = useState('')
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('')
  const [vaultResetOpen, setVaultResetOpen] = useState(false)
  const [vaultResetChallenge, setVaultResetChallenge] = useState<{
    challengeId: string
    expiresAt: string
  } | null>(null)
  const [vaultResetAuthorized, setVaultResetAuthorized] = useState(false)
  const [vaultResetCode, setVaultResetCode] = useState('')
  const [vaultResetAcknowledged, setVaultResetAcknowledged] = useState(false)
  const [vaultResetError, setVaultResetError] = useState('')
  const [vaultResetBusy, setVaultResetBusy] = useState(false)
  const [showPassphrase, setShowPassphrase] = useState(false)
  const [showConfirmPassphrase, setShowConfirmPassphrase] = useState(false)
  const [showAccountPassword, setShowAccountPassword] = useState(false)
  const [showConfirmAccountPassword, setShowConfirmAccountPassword] =
    useState(false)
  const [showAdminCurrentPassword, setShowAdminCurrentPassword] =
    useState(false)
  const [showAdminNewPassword, setShowAdminNewPassword] = useState(false)
  const [showAdminConfirmPassword, setShowAdminConfirmPassword] =
    useState(false)
  const [email, setEmail] = useState('')
  const [verificationToken, setVerificationToken] = useState(
    () => new URLSearchParams(window.location.search).get('token') ?? '',
  )
  const [emailVerificationComplete, setEmailVerificationComplete] =
    useState(false)
  const [verificationEmailSent, setVerificationEmailSent] = useState(false)
  const [directoryHandle, setDirectoryHandle] =
    useState<VaultDirectoryHandle | null>(null)
  const [directoryError, setDirectoryError] = useState('')
  const [inviteCode, setInviteCode] = useState(
    pendingWorkspaceInvitationFromLocation,
  )
  const [invitedEmail, setInvitedEmail] = useState<string | null>(null)
  const [pendingProjectShare, setPendingProjectShare] =
    useState<PendingProjectShare | null>(() => savePendingProjectShare())
  const [invitationLookupError, setInvitationLookupError] = useState('')

  return {
    profile,
    setProfile,
    accessToken,
    setAccessToken,
    profileCheckAttempt,
    setProfileCheckAttempt,
    profileCheckFailed,
    setProfileCheckFailed,
    vaultAvailable,
    setVaultAvailable,
    legacyLocalUnlock,
    setLegacyLocalUnlock,
    passphrase,
    setPassphrase,
    confirmPassphrase,
    setConfirmPassphrase,
    accountPassword,
    setAccountPassword,
    confirmAccountPassword,
    setConfirmAccountPassword,
    adminCurrentPassword,
    setAdminCurrentPassword,
    adminNewPassword,
    setAdminNewPassword,
    adminConfirmPassword,
    setAdminConfirmPassword,
    vaultResetOpen,
    setVaultResetOpen,
    vaultResetChallenge,
    setVaultResetChallenge,
    vaultResetAuthorized,
    setVaultResetAuthorized,
    vaultResetCode,
    setVaultResetCode,
    vaultResetAcknowledged,
    setVaultResetAcknowledged,
    vaultResetError,
    setVaultResetError,
    vaultResetBusy,
    setVaultResetBusy,
    showPassphrase,
    setShowPassphrase,
    showConfirmPassphrase,
    setShowConfirmPassphrase,
    showAccountPassword,
    setShowAccountPassword,
    showConfirmAccountPassword,
    setShowConfirmAccountPassword,
    showAdminCurrentPassword,
    setShowAdminCurrentPassword,
    showAdminNewPassword,
    setShowAdminNewPassword,
    showAdminConfirmPassword,
    setShowAdminConfirmPassword,
    email,
    setEmail,
    verificationToken,
    setVerificationToken,
    emailVerificationComplete,
    setEmailVerificationComplete,
    verificationEmailSent,
    setVerificationEmailSent,
    directoryHandle,
    setDirectoryHandle,
    directoryError,
    setDirectoryError,
    inviteCode,
    setInviteCode,
    invitedEmail,
    setInvitedEmail,
    pendingProjectShare,
    setPendingProjectShare,
    invitationLookupError,
    setInvitationLookupError,
  }
}
