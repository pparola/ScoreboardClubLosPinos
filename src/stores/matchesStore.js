import { ref } from 'vue'
import { defineStore } from 'pinia'
import { canRoleOperateSport } from '@/core/catalog.js'
import {
  changeMatchPeriod,
  createBatchMatches,
  createSingleMatch,
  deleteMatch,
  recordMatchEventAtomic,
  subscribeMatch,
  subscribeMatchEvents,
  subscribeMatches,
  undoLatestMatchEventAtomic,
  updateMatchClock,
  updateMatchEventPlayer
} from '@/services/matchService.js'
import {
  DEFAULT_PIN_HOURS,
  createOrRefreshMatchPin,
  setMatchPinActive,
  subscribeMatchPins
} from '@/services/pinService.js'

export function filterOperableMatches(matches, { isAdmin = false, role = null, pinMatches = {} } = {}) {
  return (matches || []).filter((m) => {
    if (isAdmin) return true
    if (role && canRoleOperateSport(role, m.sport)) return true
    return Boolean(pinMatches && pinMatches[m.id])
  })
}

export const useMatchesStore = defineStore('matches', () => {
  const matches = ref([])
  const activeMatch = ref(null)
  const activeEvents = ref([])
  const pinsByMatch = ref({})
  const loading = ref(false)
  const busy = ref(false)
  const error = ref('')

  let unsubMatches = null
  let unsubActiveMatch = null
  let unsubActiveEvents = null
  let unsubPins = null

  function startMatchesFeed() {
    if (unsubMatches) return
    loading.value = true
    unsubMatches = subscribeMatches(
      (list) => {
        matches.value = list
        loading.value = false
      },
      (err) => {
        error.value = err?.message || 'Error al cargar partidos.'
        loading.value = false
      }
    )
  }

  function stopMatchesFeed() {
    if (unsubMatches) {
      unsubMatches()
      unsubMatches = null
    }
  }

  function watchMatch(matchId) {
    stopWatchMatch()
    if (!matchId) return
    unsubActiveMatch = subscribeMatch(
      matchId,
      (m) => {
        activeMatch.value = m
      },
      (err) => {
        error.value = err?.message || 'Error al sincronizar el partido.'
      }
    )
    unsubActiveEvents = subscribeMatchEvents(
      matchId,
      (evts) => {
        activeEvents.value = evts
      },
      (err) => {
        error.value = err?.message || 'Error al cargar eventos del partido.'
      }
    )
  }

  function stopWatchMatch() {
    if (unsubActiveMatch) {
      unsubActiveMatch()
      unsubActiveMatch = null
    }
    if (unsubActiveEvents) {
      unsubActiveEvents()
      unsubActiveEvents = null
    }
    activeMatch.value = null
    activeEvents.value = []
  }

  function startPinsFeed() {
    if (unsubPins) return
    unsubPins = subscribeMatchPins(
      (map) => {
        pinsByMatch.value = map
      },
      (err) => {
        error.value = err?.message || 'No se pudieron leer los PINs.'
      }
    )
  }

  function stopPinsFeed() {
    if (unsubPins) {
      unsubPins()
      unsubPins = null
    }
    pinsByMatch.value = {}
  }

  async function createMatch(input, createdBy = '') {
    busy.value = true
    error.value = ''
    try {
      return await createSingleMatch(input, { createdBy, pinHours: DEFAULT_PIN_HOURS })
    } catch (err) {
      error.value = err?.message || 'No se pudo crear el partido.'
      throw err
    } finally {
      busy.value = false
    }
  }

  async function createMatchBatch(input, createdBy = '') {
    busy.value = true
    error.value = ''
    try {
      return await createBatchMatches(input, { createdBy, pinHours: DEFAULT_PIN_HOURS })
    } catch (err) {
      error.value = err?.message || 'No se pudo crear la jornada en lote.'
      throw err
    } finally {
      busy.value = false
    }
  }

  async function removeMatch(matchId) {
    busy.value = true
    error.value = ''
    try {
      await deleteMatch(matchId)
    } catch (err) {
      error.value = err?.message || 'No se pudo eliminar el partido.'
      throw err
    } finally {
      busy.value = false
    }
  }

  async function regeneratePin(matchId, createdBy = '') {
    busy.value = true
    error.value = ''
    try {
      return await createOrRefreshMatchPin(matchId, { createdBy, hours: DEFAULT_PIN_HOURS })
    } catch (err) {
      error.value = err?.message || 'No se pudo regenerar el PIN.'
      throw err
    } finally {
      busy.value = false
    }
  }

  async function togglePinActive(matchId, nextActive) {
    busy.value = true
    error.value = ''
    try {
      await setMatchPinActive(matchId, nextActive, { hours: DEFAULT_PIN_HOURS })
    } catch (err) {
      error.value = err?.message || 'No se pudo actualizar el estado del PIN.'
      throw err
    } finally {
      busy.value = false
    }
  }

  async function runClockAction(match, action, deltaSec = 0) {
    busy.value = true
    error.value = ''
    try {
      await updateMatchClock(match, action, deltaSec)
    } catch (err) {
      error.value = err?.code === 'permission-denied'
        ? 'Sin permisos para operar este partido (el PIN pudo haber sido revocado o vencido).'
        : err?.message || 'Error al actualizar el reloj.'
      throw err
    } finally {
      busy.value = false
    }
  }

  async function setPeriod(match, nextPeriod) {
    busy.value = true
    error.value = ''
    try {
      await changeMatchPeriod(match, nextPeriod)
    } catch (err) {
      error.value = err?.code === 'permission-denied'
        ? 'Sin permisos para cambiar el período.'
        : err?.message || 'Error al cambiar de período.'
      throw err
    } finally {
      busy.value = false
    }
  }

  async function addEvent(match, eventInput) {
    busy.value = true
    error.value = ''
    try {
      return await recordMatchEventAtomic(match, eventInput)
    } catch (err) {
      error.value = err?.code === 'permission-denied'
        ? 'Sin permisos para registrar tantos (verificá tu sesión o PIN).'
        : err?.message || 'Error al registrar el evento.'
      throw err
    } finally {
      busy.value = false
    }
  }

  async function editEventPlayerName(matchId, eventId, playerName) {
    busy.value = true
    error.value = ''
    try {
      await updateMatchEventPlayer(matchId, eventId, playerName)
    } catch (err) {
      error.value = err?.message || 'No se pudo actualizar el jugador.'
      throw err
    } finally {
      busy.value = false
    }
  }

  async function undoLast(match, events) {
    busy.value = true
    error.value = ''
    try {
      return await undoLatestMatchEventAtomic(match, events)
    } catch (err) {
      error.value = err?.code === 'permission-denied'
        ? 'Sin permisos para deshacer eventos.'
        : err?.message || 'Error al deshacer el último evento.'
      throw err
    } finally {
      busy.value = false
    }
  }

  return {
    matches,
    activeMatch,
    activeEvents,
    pinsByMatch,
    loading,
    busy,
    error,
    startMatchesFeed,
    stopMatchesFeed,
    watchMatch,
    stopWatchMatch,
    startPinsFeed,
    stopPinsFeed,
    createMatch,
    createMatchBatch,
    removeMatch,
    regeneratePin,
    togglePinActive,
    runClockAction,
    setPeriod,
    addEvent,
    editEventPlayerName,
    undoLast
  }
})
