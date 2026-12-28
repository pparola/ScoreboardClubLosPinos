import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { USER_ROLES } from '@/core/catalog.js'
import { evaluateRouteAccess, getPostLoginDestination } from '@/router/guards.js'
import { canModifyAdminAccount, countActiveAdmins } from '@/services/userService.js'
import { filterOperableMatches, useMatchesStore } from '@/stores/matchesStore.js'
import { useAuthStore } from '@/stores/authStore.js'
import { defaultScopeForRole, useUsersStore } from '@/stores/usersStore.js'
import { useBoardsStore } from '@/stores/boardsStore.js'

vi.mock('@/services/authService.js', () => ({
  mapAuthError: vi.fn((err) => {
    if (err?.code === 'permission-denied') return 'PIN inválido, vencido o revocado por Administración.'
    return err?.message || 'Error auth'
  }),
  subscribeAuthState: vi.fn(() => () => {}),
  fetchStaffProfile: vi.fn(),
  loginWithEmail: vi.fn(),
  sendPasswordRecovery: vi.fn(),
  logoutCurrentUser: vi.fn(),
  unlockMatchWithPin: vi.fn(),
  createStaffUserAccount: vi.fn()
}))

vi.mock('@/services/matchService.js', () => ({
  subscribeMatches: vi.fn(() => () => {}),
  subscribeMatch: vi.fn(() => () => {}),
  subscribeMatchEvents: vi.fn(() => () => {}),
  createSingleMatch: vi.fn(),
  createBatchMatches: vi.fn(),
  deleteMatch: vi.fn(),
  updateMatchClock: vi.fn(),
  changeMatchPeriod: vi.fn(),
  recordMatchEventAtomic: vi.fn(),
  updateMatchEventPlayer: vi.fn(),
  undoLatestMatchEventAtomic: vi.fn()
}))

vi.mock('@/services/pinService.js', () => ({
  DEFAULT_PIN_HOURS: 6,
  subscribeMatchPins: vi.fn(() => () => {}),
  createOrRefreshMatchPin: vi.fn(),
  setMatchPinActive: vi.fn()
}))

vi.mock('@/services/userService.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    subscribeStaffUsers: vi.fn(() => () => {}),
    updateStaffUser: vi.fn(),
    deleteStaffUser: vi.fn()
  }
})

vi.mock('@/services/boardService.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    subscribeBoards: vi.fn(() => () => {}),
    subscribeRivals: vi.fn(() => () => {}),
    assignMatchToBoard: vi.fn(),
    saveRival: vi.fn(),
    deleteRival: vi.fn()
  }
})

import * as authService from '@/services/authService.js'
import * as matchService from '@/services/matchService.js'
import * as pinService from '@/services/pinService.js'
import * as userService from '@/services/userService.js'
import * as boardService from '@/services/boardService.js'

describe('Fase 2 — Auth, Guards, Users, Admin Fixture & Operator Console', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('Route guards & dual login redirects', () => {
    it('redirects staff by role after login (admin -> /admin, operator -> /operador)', () => {
      expect(getPostLoginDestination(USER_ROLES.ADMIN)).toBe('/admin')
      expect(getPostLoginDestination(USER_ROLES.OP_RUGBY)).toBe('/operador')
      expect(getPostLoginDestination(USER_ROLES.OP_HOCKEY)).toBe('/operador')
    })

    it('blocks non-admin operators from /admin and /admin/usuarios while keeping public & PIN routes open', () => {
      expect(
        evaluateRouteAccess({ meta: { requiresAdmin: true }, isAdmin: false, isStaff: true, role: USER_ROLES.OP_RUGBY })
      ).toBe('/operador')
      expect(
        evaluateRouteAccess({ meta: { requiresAdmin: true }, isAdmin: false, isStaff: false })
      ).toBe('/login')
      expect(
        evaluateRouteAccess({ meta: { requiresAdmin: true }, isAdmin: true, isStaff: true, role: USER_ROLES.ADMIN })
      ).toBeNull()

      // Public spectators never require login
      expect(evaluateRouteAccess({ meta: { public: true }, isAdmin: false, isStaff: false })).toBeNull()

      // Guest arriving at /operador/:id is allowed through to show inline PIN gate
      expect(
        evaluateRouteAccess({ meta: { operatorRoute: true }, params: { id: 'rugby-1' }, isAdmin: false, isStaff: false })
      ).toBeNull()
      // Guest arriving at /operador without :id goes to /login
      expect(
        evaluateRouteAccess({ meta: { operatorRoute: true }, params: {}, isAdmin: false, isStaff: false })
      ).toBe('/login')
    })

    it('blocks suspended staff user during login and supports password recovery', async () => {
      const authStore = useAuthStore()
      authService.loginWithEmail.mockRejectedValueOnce(
        new Error('Tu cuenta está suspendida. Contactá a un Administrador del club.')
      )

      await expect(authStore.signInStaff('susp@club.com', 'secret')).rejects.toThrow(/suspendida/)
      expect(authStore.error).toContain('suspendida')
      expect(authStore.isStaff).toBe(false)

      authService.sendPasswordRecovery.mockResolvedValueOnce()
      await authStore.requestPasswordReset('ok@club.com')
      expect(authService.sendPasswordRecovery).toHaveBeenCalledWith('ok@club.com')
    })

    it('unlocks only the PIN-validated match for guest operators and rejects invalid/revoked PINs', async () => {
      const authStore = useAuthStore()
      authService.unlockMatchWithPin.mockResolvedValueOnce({
        sessionId: 'rugby-1_anon1',
        uid: 'anon1',
        matchId: 'rugby-1'
      })

      await authStore.signInWithPin('rugby-1', '482915')
      expect(authStore.canOperateMatch({ id: 'rugby-1', sport: 'rugby' })).toBe(true)
      expect(authStore.canOperateMatch({ id: 'hockey-1', sport: 'hockey' })).toBe(false)

      authService.unlockMatchWithPin.mockRejectedValueOnce({ code: 'permission-denied' })
      await expect(authStore.signInWithPin('hockey-1', '000000')).rejects.toBeTruthy()
      expect(authStore.error).toContain('PIN inválido, vencido o revocado')
      expect(authStore.canOperateMatch({ id: 'hockey-1', sport: 'hockey' })).toBe(false)
    })
  })

  describe('Staff user management & last active Admin protection', () => {
    it('prevents suspending, demoting, or deleting the last active Admin', async () => {
      const singleAdminList = [
        { uid: 'u1', name: 'Pablo', role: USER_ROLES.ADMIN, active: true },
        { uid: 'u2', name: 'Martín', role: USER_ROLES.OP_RUGBY, active: true }
      ]

      expect(countActiveAdmins(singleAdminList)).toBe(1)
      expect(canModifyAdminAccount(singleAdminList, 'u1', { nextActive: false }).allowed).toBe(false)
      expect(canModifyAdminAccount(singleAdminList, 'u1', { nextRole: USER_ROLES.OP_RUGBY }).allowed).toBe(false)
      expect(canModifyAdminAccount(singleAdminList, 'u1', { deleting: true }).allowed).toBe(false)
      expect(canModifyAdminAccount(singleAdminList, 'u2', { nextActive: false }).allowed).toBe(true)

      const usersStore = useUsersStore()
      usersStore.users = singleAdminList

      await expect(usersStore.setUserActive('u1', false)).rejects.toThrow(/al menos un Administrador activo/)
      await expect(usersStore.changeRole('u1', USER_ROLES.OP_RUGBY)).rejects.toThrow(/al menos un Administrador activo/)
      await expect(usersStore.removeUser('u1')).rejects.toThrow(/al menos un Administrador activo/)
      expect(userService.updateStaffUser).not.toHaveBeenCalled()
      expect(userService.deleteStaffUser).not.toHaveBeenCalled()
    })

    it('allows Admin creation of fixed operator without signing out current Admin', async () => {
      const authStore = useAuthStore()
      authStore.profile = { uid: 'admin-1', name: 'Admin', role: USER_ROLES.ADMIN, active: true }

      const usersStore = useUsersStore()
      authService.createStaffUserAccount.mockResolvedValueOnce({
        uid: 'op-new',
        name: 'Lucas Gómez',
        email: 'lucas@club.com',
        role: USER_ROLES.OP_RUGBY,
        scope: defaultScopeForRole(USER_ROLES.OP_RUGBY),
        active: true
      })

      const created = await usersStore.createUser({
        name: 'Lucas Gómez',
        email: 'lucas@club.com',
        role: USER_ROLES.OP_RUGBY,
        scope: defaultScopeForRole(USER_ROLES.OP_RUGBY)
      })
      expect(created.uid).toBe('op-new')
      expect(authStore.isAdmin).toBe(true)
    })
  })

  describe('Admin fixture, PIN lifecycle, boards & sport-filtered operator actions', () => {
    it('filters operable matches strictly by fixed operator sport role', () => {
      const sample = [
        { id: 'r1', sport: 'rugby' },
        { id: 'h1', sport: 'hockey' },
        { id: 'r2', sport: 'rugby' }
      ]

      expect(filterOperableMatches(sample, { role: USER_ROLES.OP_RUGBY }).map((m) => m.id)).toEqual(['r1', 'r2'])
      expect(filterOperableMatches(sample, { role: USER_ROLES.OP_HOCKEY }).map((m) => m.id)).toEqual(['h1'])
      expect(filterOperableMatches(sample, { isAdmin: true }).length).toBe(3)
    })

    it('creates single/batch matches with 6h PINs, revokes PINs, and assigns physical Arduino boards', async () => {
      const matchesStore = useMatchesStore()
      matchService.createBatchMatches.mockResolvedValueOnce([
        { matchId: 'm1', category: 'M19', pin: '111111' },
        { matchId: 'm2', category: 'Primera', pin: '222222' }
      ])

      const batch = await matchesStore.createMatchBatch(
        { sport: 'rugby', categories: ['M19', 'Primera'], clubSide: 'home', rivalName: 'San Marcos' },
        'admin-1'
      )
      expect(batch).toHaveLength(2)
      expect(matchService.createBatchMatches).toHaveBeenCalledWith(
        expect.objectContaining({ categories: ['M19', 'Primera'] }),
        expect.objectContaining({ pinHours: 6 })
      )

      await matchesStore.togglePinActive('m1', false)
      expect(pinService.setMatchPinActive).toHaveBeenCalledWith('m1', false, { hours: 6 })

      const boardsStore = useBoardsStore()
      await boardsStore.setBoardMatch('cancha-principal', 'm1')
      expect(boardService.assignMatchToBoard).toHaveBeenCalledWith(
        'cancha-principal',
        'm1',
        'Cancha Principal (Rugby)'
      )
    })

    it('delegates clock adjust, atomic event apply, post-score player edit, and atomic Undo', async () => {
      const matchesStore = useMatchesStore()
      const sampleMatch = { id: 'r1', sport: 'rugby', homeScore: 0, awayScore: 0 }

      await matchesStore.runClockAction(sampleMatch, 'adjust', -60)
      expect(matchService.updateMatchClock).toHaveBeenCalledWith(sampleMatch, 'adjust', -60)

      await matchesStore.addEvent(sampleMatch, { type: 'try', side: 'home', playerName: '' })
      expect(matchService.recordMatchEventAtomic).toHaveBeenCalledWith(sampleMatch, {
        type: 'try',
        side: 'home',
        playerName: ''
      })

      await matchesStore.editEventPlayerName('r1', 'e1', 'M. López')
      expect(matchService.updateMatchEventPlayer).toHaveBeenCalledWith('r1', 'e1', 'M. López')

      await matchesStore.undoLast(sampleMatch, [{ id: 'e1', type: 'try', side: 'home' }])
      expect(matchService.undoLatestMatchEventAtomic).toHaveBeenCalled()
    })
  })
})
