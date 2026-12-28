import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { USER_ROLES, canRoleOperateSport } from '@/core/catalog.js'
import {
  fetchStaffProfile,
  loginWithEmail,
  logoutCurrentUser,
  mapAuthError,
  sendPasswordRecovery,
  subscribeAuthState,
  unlockMatchWithPin
} from '@/services/authService.js'

let initPromise = null
let unsubscribeAuth = null

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const profile = ref(null)
  const initialized = ref(false)
  const loading = ref(false)
  const error = ref('')
  const unlockedPinMatches = ref({})

  const isSignedIn = computed(() => Boolean(user.value))
  const isStaff = computed(() => Boolean(profile.value && profile.value.active))
  const role = computed(() => (isStaff.value ? profile.value.role : null))
  const isAdmin = computed(() => role.value === USER_ROLES.ADMIN)

  function hasPinForMatch(matchId) {
    return Boolean(matchId && unlockedPinMatches.value[matchId])
  }

  function canOperateMatch(match) {
    if (!match) return false
    if (isAdmin.value) return true
    if (isStaff.value && canRoleOperateSport(role.value, match.sport)) return true
    return hasPinForMatch(match.id)
  }

  function canOperateSport(sport) {
    if (isAdmin.value) return true
    return isStaff.value && canRoleOperateSport(role.value, sport)
  }

  function initAuth() {
    if (initPromise) return initPromise

    initPromise = new Promise((resolve) => {
      unsubscribeAuth = subscribeAuthState(async (fbUser) => {
        user.value = fbUser
        if (fbUser && !fbUser.isAnonymous) {
          try {
            const loaded = await fetchStaffProfile(fbUser.uid)
            if (loaded && loaded.active) {
              profile.value = loaded
            } else {
              profile.value = null
            }
          } catch {
            profile.value = null
          }
        } else {
          profile.value = null
        }
        initialized.value = true
        resolve()
      })
    })

    return initPromise
  }

  async function signInStaff(email, password) {
    loading.value = true
    error.value = ''
    try {
      const res = await loginWithEmail(email, password)
      user.value = res.user
      profile.value = res.profile
      return res.profile
    } catch (err) {
      error.value = mapAuthError(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function requestPasswordReset(email) {
    loading.value = true
    error.value = ''
    try {
      await sendPasswordRecovery(email)
    } catch (err) {
      error.value = mapAuthError(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function signInWithPin(matchId, pin) {
    loading.value = true
    error.value = ''
    try {
      const session = await unlockMatchWithPin(matchId, pin)
      unlockedPinMatches.value = {
        ...unlockedPinMatches.value,
        [matchId]: { sessionId: session.sessionId, uid: session.uid, unlockedAt: Date.now() }
      }
      return session
    } catch (err) {
      error.value = mapAuthError(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  function revokeLocalPin(matchId) {
    const copy = { ...unlockedPinMatches.value }
    delete copy[matchId]
    unlockedPinMatches.value = copy
  }

  async function signOutUser() {
    loading.value = true
    error.value = ''
    try {
      await logoutCurrentUser()
      user.value = null
      profile.value = null
      unlockedPinMatches.value = {}
    } finally {
      loading.value = false
    }
  }

  function dispose() {
    if (unsubscribeAuth) {
      unsubscribeAuth()
      unsubscribeAuth = null
      initPromise = null
    }
  }

  return {
    user,
    profile,
    initialized,
    loading,
    error,
    unlockedPinMatches,
    isSignedIn,
    isStaff,
    role,
    isAdmin,
    hasPinForMatch,
    canOperateMatch,
    canOperateSport,
    initAuth,
    signInStaff,
    requestPasswordReset,
    signInWithPin,
    revokeLocalPin,
    signOutUser,
    dispose
  }
})
