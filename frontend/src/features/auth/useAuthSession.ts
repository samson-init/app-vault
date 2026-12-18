import { useEffect } from 'react'
import { getProfile, getWorkspaceInvitation } from '../shared/api'
import type { Screen } from '../shared/app-routing'
import { getVaultDirectory, hasVault } from '../vault/vault'
import type { useAuthState } from './useAuthState'

interface AuthSessionOptions {
  auth: ReturnType<typeof useAuthState>
  screen: Screen
  setError: (message: string) => void
  navigate: (nextScreen: Screen) => void
}

function hasHttpStatus(cause: unknown, status: number): boolean {
  return (
    typeof cause === 'object' &&
    cause !== null &&
    'status' in cause &&
    cause.status === status
  )
}

export function useAuthSession({
  auth,
  screen,
  setError,
  navigate,
}: AuthSessionOptions) {
  const {
    accessToken,
    profile,
    profileCheckAttempt,
    inviteCode,
    setAccessToken,
    setDirectoryHandle,
    setEmail,
    setInvitedEmail,
    setInvitationLookupError,
    setProfile,
    setProfileCheckFailed,
    setVaultAvailable,
  } = auth

  useEffect(() => {
    hasVault()
      .then(setVaultAvailable)
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error
            ? cause.message
            : 'Could not check local vault storage.',
        )
        setVaultAvailable(false)
      })
  }, [setError, setVaultAvailable])

  useEffect(() => {
    if (
      (screen !== 'unlock' && screen !== 'vault-setup') ||
      !accessToken ||
      profile
    )
      return
    let cancelled = false
    void getProfile(accessToken)
      .then((account) => {
        if (cancelled) return
        setProfile(account)
        setEmail(account.email)
        void getVaultDirectory()
          .then((handle) => {
            if (!cancelled && handle) setDirectoryHandle(handle)
          })
          .catch((cause: unknown) => {
            if (!cancelled) {
              setError(
                cause instanceof Error
                  ? cause.message
                  : 'Could not access the selected folder.',
              )
            }
          })
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        if (hasHttpStatus(cause, 401)) {
          sessionStorage.removeItem('devvault-access-token')
          setAccessToken(null)
          setProfile(null)
          navigate('login')
          return
        }
        setError(
          cause instanceof Error
            ? cause.message
            : 'Could not verify your account session.',
        )
        setProfileCheckFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [
    accessToken,
    navigate,
    profile,
    profileCheckAttempt,
    screen,
    setAccessToken,
    setDirectoryHandle,
    setEmail,
    setError,
    setProfile,
    setProfileCheckFailed,
  ])

  useEffect(() => {
    const invitationCode = inviteCode.trim()
    if (!invitationCode) return
    let active = true
    void getWorkspaceInvitation(invitationCode)
      .then((invitation) => {
        if (!active) return
        setInvitedEmail(invitation.email)
        setEmail(invitation.email)
        setInvitationLookupError('')
      })
      .catch((cause: unknown) => {
        if (!active) return
        setInvitedEmail(null)
        setInvitationLookupError(
          cause instanceof Error
            ? cause.message
            : 'This invitation is unavailable.',
        )
      })
    return () => {
      active = false
    }
  }, [inviteCode, setEmail, setInvitedEmail, setInvitationLookupError])
}
