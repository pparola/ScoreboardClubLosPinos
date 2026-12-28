import { ref } from 'vue'
import { defineStore } from 'pinia'
import { USER_ROLES } from '@/core/catalog.js'
import {
  createStaffUserAccount,
  mapAuthError,
  sendPasswordRecovery
} from '@/services/authService.js'
import {
  canModifyAdminAccount,
  deleteStaffUser,
  subscribeStaffUsers,
  updateStaffUser
} from '@/services/userService.js'

export function defaultScopeForRole(role) {
  if (role === USER_ROLES.ADMIN) return 'Control total'
  if (role === USER_ROLES.OP_RUGBY) return 'Rugby · Todas (M15+)'
  if (role === USER_ROLES.OP_HOCKEY) return 'Hockey · Todas'
  return 'Rugby y Hockey'
}

export const useUsersStore = defineStore('users', () => {
  const users = ref([])
  const loading = ref(false)
  const busy = ref(false)
  const error = ref('')

  let unsubUsers = null

  function startUsersFeed() {
    if (unsubUsers) return
    loading.value = true
    unsubUsers = subscribeStaffUsers(
      (list) => {
        users.value = list
        loading.value = false
      },
      (err) => {
        error.value = err?.message || 'Error al cargar usuarios.'
        loading.value = false
      }
    )
  }

  function stopUsersFeed() {
    if (unsubUsers) {
      unsubUsers()
      unsubUsers = null
    }
  }

  async function createUser(payload) {
    busy.value = true
    error.value = ''
    try {
      return await createStaffUserAccount(payload)
    } catch (err) {
      error.value = mapAuthError(err)
      throw err
    } finally {
      busy.value = false
    }
  }

  async function changeRole(uid, nextRole) {
    error.value = ''
    const check = canModifyAdminAccount(users.value, uid, { nextRole })
    if (!check.allowed) {
      error.value = check.reason
      throw new Error(check.reason)
    }
    busy.value = true
    try {
      await updateStaffUser(uid, { role: nextRole, scope: defaultScopeForRole(nextRole) })
    } catch (err) {
      error.value = err?.message || 'No se pudo cambiar el rol.'
      throw err
    } finally {
      busy.value = false
    }
  }

  async function setUserActive(uid, nextActive) {
    error.value = ''
    const check = canModifyAdminAccount(users.value, uid, { nextActive })
    if (!check.allowed) {
      error.value = check.reason
      throw new Error(check.reason)
    }
    busy.value = true
    try {
      await updateStaffUser(uid, { active: Boolean(nextActive) })
    } catch (err) {
      error.value = err?.message || 'No se pudo actualizar el estado del usuario.'
      throw err
    } finally {
      busy.value = false
    }
  }

  async function removeUser(uid) {
    error.value = ''
    const check = canModifyAdminAccount(users.value, uid, { deleting: true })
    if (!check.allowed) {
      error.value = check.reason
      throw new Error(check.reason)
    }
    busy.value = true
    try {
      await deleteStaffUser(uid)
    } catch (err) {
      error.value = err?.message || 'No se pudo eliminar el usuario.'
      throw err
    } finally {
      busy.value = false
    }
  }

  async function sendResetToUser(email) {
    busy.value = true
    error.value = ''
    try {
      await sendPasswordRecovery(email)
    } catch (err) {
      error.value = mapAuthError(err)
      throw err
    } finally {
      busy.value = false
    }
  }

  return {
    users,
    loading,
    busy,
    error,
    startUsersFeed,
    stopUsersFeed,
    createUser,
    changeRole,
    setUserActive,
    removeUser,
    sendResetToUser
  }
})
