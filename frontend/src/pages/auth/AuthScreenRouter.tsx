import { lazy, Suspense, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import {
  savePendingProjectShare,
  type Screen,
} from '../../features/shared/app-routing'
import AdminPasswordScreen from './AdminPasswordScreen'
import AccountAuthScreen from './AccountAuthScreen'
import EmailVerificationScreen from './EmailVerificationScreen'
import PasswordRecoveryScreen from './PasswordRecoveryScreen'
import VaultSetupScreen from './VaultSetupScreen'
import LoadingScreen from '../../components/shared/LoadingScreen'
import type { useAuthState } from '../../features/auth/useAuthState'
import type { useAuthOperations } from '../../features/auth/useAuthOperations'
import type { Appearance } from '../../features/shared/useAppearance'

const AdminConsole = lazy(() => import('../admin/AdminConsole'))
const PublicLanding = lazy(() => import('../landing/PublicLanding'))

interface AuthScreenRouterProps {
  screen: Screen
  hasSnapshot: boolean
  auth: ReturnType<typeof useAuthState>
  operations: ReturnType<typeof useAuthOperations>
  busy: boolean
  error: string
  setError: Dispatch<SetStateAction<string>>
  navigate: (nextScreen: Screen) => void
  appearance: Appearance
  onAppearanceChange: (appearance: Appearance) => void
  featureLoading: ReactNode
  children: ReactNode
}

export default function AuthScreenRouter({
  screen,
  hasSnapshot,
  auth,
  operations,
  busy,
  error,
  setError,
  navigate,
  appearance,
  onAppearanceChange,
  featureLoading,
  children,
}: AuthScreenRouterProps) {
  const signOut = () => {
    sessionStorage.removeItem('devvault-access-token')
    auth.setAccessToken(null)
    auth.setProfile(null)
    navigate('login')
  }

  if (screen === 'forgot-password' || screen === 'reset-password') {
    return (
      <PasswordRecoveryScreen
        mode={screen === 'forgot-password' ? 'request' : 'reset'}
        onSignIn={() => navigate('login')}
        onRequestNewLink={() => navigate('forgot-password')}
      />
    )
  }

  if (screen === 'landing') {
    return (
      <Suspense fallback={featureLoading}>
        <PublicLanding
          onLogin={() => navigate('login')}
          onRegister={() => navigate('register')}
          appearance={appearance}
          onAppearanceChange={onAppearanceChange}
        />
      </Suspense>
    )
  }

  if (screen === 'verify-email') {
    return (
      <EmailVerificationScreen
        email={auth.email}
        token={auth.verificationToken}
        verified={auth.emailVerificationComplete}
        emailSent={auth.verificationEmailSent}
        busy={busy}
        error={error}
        onEmailChange={auth.setEmail}
        onVerify={(event) => void operations.handleVerifyEmail(event)}
        onResend={(event) =>
          void operations.handleResendEmailVerification(event)
        }
        onSignIn={() => navigate('login')}
      />
    )
  }

  if (
    auth.profile?.role === 'system_admin' &&
    screen !== 'login' &&
    screen !== 'register' &&
    screen !== 'vault-setup'
  ) {
    if (!auth.profile.mustChangePassword && auth.accessToken) {
      return (
        <Suspense fallback={featureLoading}>
          <AdminConsole
            accessToken={auth.accessToken}
            mode='system'
            userLabel={auth.profile.email}
            profile={auth.profile}
            currentUserId={auth.profile.id}
            onSignOut={signOut}
            appearance={appearance}
            onAppearanceChange={onAppearanceChange}
          />
        </Suspense>
      )
    }

    return (
      <AdminPasswordScreen
        busy={busy}
        error={error}
        currentPassword={auth.adminCurrentPassword}
        newPassword={auth.adminNewPassword}
        confirmPassword={auth.adminConfirmPassword}
        showCurrentPassword={auth.showAdminCurrentPassword}
        showNewPassword={auth.showAdminNewPassword}
        showConfirmPassword={auth.showAdminConfirmPassword}
        onCurrentPasswordChange={auth.setAdminCurrentPassword}
        onNewPasswordChange={auth.setAdminNewPassword}
        onConfirmPasswordChange={auth.setAdminConfirmPassword}
        onToggleCurrentPassword={() =>
          auth.setShowAdminCurrentPassword((visible) => !visible)
        }
        onToggleNewPassword={() =>
          auth.setShowAdminNewPassword((visible) => !visible)
        }
        onToggleConfirmPassword={() =>
          auth.setShowAdminConfirmPassword((visible) => !visible)
        }
        onSubmit={(event) => void operations.handleAdminPasswordChange(event)}
        onSignOut={signOut}
      />
    )
  }

  if (auth.accessToken && !auth.profile && auth.profileCheckFailed) {
    return (
      <LoadingScreen
        message='Could not verify your account session.'
        error={error || undefined}
        onRetry={() => {
          setError('')
          auth.setProfileCheckFailed(false)
          auth.setProfileCheckAttempt((attempt) => attempt + 1)
        }}
        onSignOut={() => {
          signOut()
          auth.setProfileCheckFailed(false)
        }}
      />
    )
  }

  if (screen === 'vault-setup') {
    if (!auth.profile && auth.accessToken && !auth.profileCheckFailed) {
      return <LoadingScreen message='Loading your account…' />
    }
    return (
      <VaultSetupScreen
        passphrase={auth.passphrase}
        confirmPassphrase={auth.confirmPassphrase}
        showPassphrase={auth.showPassphrase}
        showConfirmPassphrase={auth.showConfirmPassphrase}
        busy={busy}
        error={error}
        onPassphraseChange={auth.setPassphrase}
        onConfirmPassphraseChange={auth.setConfirmPassphrase}
        onTogglePassphrase={() =>
          auth.setShowPassphrase((visible) => !visible)
        }
        onToggleConfirmPassphrase={() =>
          auth.setShowConfirmPassphrase((visible) => !visible)
        }
        onSubmit={(event) => void operations.handleVaultSetup(event)}
        onNavigateLanding={() => navigate('landing')}
        onSignOut={signOut}
      />
    )
  }

  if (!hasSnapshot) {
    if (
      screen === 'unlock' &&
      !auth.profile &&
      auth.accessToken &&
      !auth.profileCheckFailed
    ) {
      return <LoadingScreen message='Loading your account…' />
    }

    return (
      <AccountAuthScreen
        mode={
          screen === 'register'
            ? 'register'
            : screen === 'login'
              ? 'login'
              : 'unlock'
        }
        profile={auth.profile}
        vaultAvailable={Boolean(auth.vaultAvailable)}
        inviteCode={auth.inviteCode}
        invitedEmail={auth.invitedEmail}
        invitationLookupError={auth.invitationLookupError}
        email={auth.email}
        accountPassword={auth.accountPassword}
        confirmAccountPassword={auth.confirmAccountPassword}
        passphrase={auth.passphrase}
        showAccountPassword={auth.showAccountPassword}
        showConfirmAccountPassword={auth.showConfirmAccountPassword}
        showPassphrase={auth.showPassphrase}
        busy={busy}
        error={error}
        legacyLocalUnlock={auth.legacyLocalUnlock}
        directoryHandle={auth.directoryHandle}
        directoryError={auth.directoryError}
        vaultResetOpen={auth.vaultResetOpen}
        vaultResetChallenge={auth.vaultResetChallenge}
        vaultResetAuthorized={auth.vaultResetAuthorized}
        vaultResetCode={auth.vaultResetCode}
        vaultResetAcknowledged={auth.vaultResetAcknowledged}
        vaultResetError={auth.vaultResetError}
        vaultResetBusy={auth.vaultResetBusy}
        onEmailChange={auth.setEmail}
        onAccountPasswordChange={auth.setAccountPassword}
        onConfirmAccountPasswordChange={auth.setConfirmAccountPassword}
        onPassphraseChange={auth.setPassphrase}
        onToggleAccountPassword={() =>
          auth.setShowAccountPassword((visible) => !visible)
        }
        onToggleConfirmAccountPassword={() =>
          auth.setShowConfirmAccountPassword((visible) => !visible)
        }
        onTogglePassphrase={() =>
          auth.setShowPassphrase((visible) => !visible)
        }
        onRegistration={(event) => void operations.handleRegistration(event)}
        onLogin={(event) => void operations.handleAccountLogin(event)}
        onUnlock={(event) => void operations.handleUnlock(event)}
        onChooseDirectory={() => void operations.handleChooseDirectory()}
        onNavigate={navigate}
        onSavePendingProjectShare={() =>
          auth.setPendingProjectShare(
            savePendingProjectShare(),
          )
        }
        onSignOut={signOut}
        onBackToLogin={() => {
          auth.setLegacyLocalUnlock(false)
          navigate('login')
        }}
        onOpenVaultReset={() => {
          auth.setVaultResetOpen(true)
          auth.setVaultResetError('')
        }}
        onRequestVaultReset={(event) =>
          void operations.handleRequestVaultReset(event)
        }
        onConfirmVaultReset={(event) =>
          void operations.handleConfirmVaultReset(event)
        }
        onCompleteVaultReset={() =>
          void operations.handleCompleteVaultReset()
        }
        onCancelVaultReset={() => {
          auth.setVaultResetOpen(false)
          auth.setVaultResetChallenge(null)
          auth.setVaultResetAuthorized(false)
          auth.setVaultResetCode('')
          auth.setAccountPassword('')
          auth.setVaultResetAcknowledged(false)
          auth.setVaultResetError('')
        }}
        onVaultResetCodeChange={auth.setVaultResetCode}
        onVaultResetAcknowledgedChange={auth.setVaultResetAcknowledged}
        onOpenLegacyUnlock={() => {
          auth.setLegacyLocalUnlock(true)
          setError('')
          auth.setPassphrase('')
          navigate('unlock')
        }}
      />
    )
  }

  if (auth.vaultAvailable === null) {
    return <LoadingScreen message='Opening local vault storage…' />
  }

  return children
}
