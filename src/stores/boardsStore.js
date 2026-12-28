import { ref } from 'vue'
import { defineStore } from 'pinia'
import {
  DEFAULT_BOARDS,
  assignMatchToBoard,
  createPhysicalBoard,
  deleteRival,
  saveRival,
  subscribeBoards,
  subscribeRivals
} from '@/services/boardService.js'

export const useBoardsStore = defineStore('boards', () => {
  const boards = ref(DEFAULT_BOARDS.map((b) => ({ ...b, activeMatchId: '', mode: 'idle' })))
  const rivals = ref([])
  const busy = ref(false)
  const error = ref('')

  let unsubBoards = null
  let unsubRivals = null

  function startFeeds() {
    if (!unsubBoards) {
      unsubBoards = subscribeBoards(
        (list) => {
          boards.value = list
        },
        (err) => {
          error.value = err?.message || 'Error al cargar tableros LED.'
        }
      )
    }
    if (!unsubRivals) {
      unsubRivals = subscribeRivals(
        (list) => {
          rivals.value = list
        },
        (err) => {
          error.value = err?.message || 'Error al cargar rivales.'
        }
      )
    }
  }

  function stopFeeds() {
    if (unsubBoards) {
      unsubBoards()
      unsubBoards = null
    }
    if (unsubRivals) {
      unsubRivals()
      unsubRivals = null
    }
  }

  async function setBoardMatch(boardId, matchId) {
    busy.value = true
    error.value = ''
    try {
      const board = boards.value.find((b) => b.id === boardId)
      await assignMatchToBoard(boardId, matchId, board?.name || boardId)
    } catch (err) {
      error.value = err?.message || 'No se pudo actualizar el tablero físico.'
      throw err
    } finally {
      busy.value = false
    }
  }

  async function addBoard(name) {
    busy.value = true
    error.value = ''
    try {
      return await createPhysicalBoard(name)
    } catch (err) {
      error.value = err?.message || 'No se pudo crear el tablero físico.'
      throw err
    } finally {
      busy.value = false
    }
  }

  async function addRival(input) {
    busy.value = true
    error.value = ''
    try {
      await saveRival(input)
    } catch (err) {
      error.value = err?.message || 'No se pudo guardar el club rival.'
      throw err
    } finally {
      busy.value = false
    }
  }

  async function removeRival(rivalId) {
    busy.value = true
    error.value = ''
    try {
      await deleteRival(rivalId)
    } catch (err) {
      error.value = err?.message || 'No se pudo eliminar el rival.'
      throw err
    } finally {
      busy.value = false
    }
  }

  return {
    boards,
    rivals,
    busy,
    error,
    startFeeds,
    stopFeeds,
    setBoardMatch,
    addBoard,
    addRival,
    removeRival
  }
})
