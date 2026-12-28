import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { onRequest } from 'firebase-functions/v2/https'
import { createBoardRequestHandler } from './lib/boardHandler.js'

initializeApp()
const db = getFirestore()

async function loadMatchForBoard(boardId) {
  const boardSnap = await db.collection('boards').doc(boardId).get()
  if (!boardSnap.exists) return null

  const boardData = boardSnap.data() || {}
  const activeMatchId = String(boardData.activeMatchId || '').trim()
  if (!activeMatchId || boardData.mode === 'idle') return null

  const matchSnap = await db.collection('matches').doc(activeMatchId).get()
  if (!matchSnap.exists) return null
  return { id: matchSnap.id, ...matchSnap.data() }
}

const handler = createBoardRequestHandler({ loadMatchForBoard })

export const boardApi = onRequest(
  {
    region: 'us-central1',
    cors: false,
    maxInstances: 10
  },
  handler
)
