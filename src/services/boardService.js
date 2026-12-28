import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc
} from 'firebase/firestore'
import { db } from '@/firebase/client.js'

export const DEFAULT_BOARDS = Object.freeze([
  { id: 'cancha-principal', name: 'Cancha Principal (Rugby)', sport: 'rugby' },
  { id: 'cancha-hockey', name: 'Cancha Hockey', sport: 'hockey' }
])

export function normalizeBoardSlug(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48)
}

export async function createPhysicalBoard(name) {
  const cleanName = String(name || '').trim()
  const slug = normalizeBoardSlug(cleanName)
  if (!cleanName || !slug) {
    throw new Error('Ingresá un nombre válido para el tablero físico (ej: Cancha 2 Rugby).')
  }

  await setDoc(
    doc(db, 'boards', slug),
    {
      name: cleanName,
      activeMatchId: '',
      mode: 'idle',
      updatedAt: serverTimestamp()
    },
    { merge: true }
  )

  return { id: slug, name: cleanName, activeMatchId: '', mode: 'idle' }
}

export function subscribeBoards(onUpdate, onError) {
  return onSnapshot(
    collection(db, 'boards'),
    (snap) => {
      const map = {}
      for (const b of DEFAULT_BOARDS) {
        map[b.id] = { ...b, activeMatchId: '', mode: 'idle' }
      }
      for (const d of snap.docs) {
        map[d.id] = { ...(map[d.id] || { id: d.id, name: d.id }), ...d.data(), id: d.id }
      }
      onUpdate(Object.values(map))
    },
    (err) => onError && onError(err)
  )
}

export async function assignMatchToBoard(boardId, matchId, boardName = '') {
  const cleanMatchId = String(matchId || '').trim()
  await setDoc(
    doc(db, 'boards', boardId),
    {
      name: boardName || DEFAULT_BOARDS.find((b) => b.id === boardId)?.name || boardId,
      activeMatchId: cleanMatchId,
      mode: cleanMatchId ? 'match' : 'idle',
      updatedAt: serverTimestamp()
    },
    { merge: true }
  )
}

export function subscribeRivals(onUpdate, onError) {
  const q = query(collection(db, 'rivals'), orderBy('name', 'asc'))
  return onSnapshot(
    q,
    (snap) => onUpdate(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => onError && onError(err)
  )
}

export async function saveRival({ name, shortName = '', color = '#1e293b' }) {
  const cleanName = String(name || '').trim()
  if (!cleanName) throw new Error('Ingresá el nombre del club rival.')
  const id = cleanName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

  await setDoc(
    doc(db, 'rivals', id || `rival-${Date.now()}`),
    {
      name: cleanName,
      shortName: String(shortName || cleanName.slice(0, 12)).toUpperCase(),
      color,
      updatedAt: serverTimestamp()
    },
    { merge: true }
  )
}

export async function deleteRival(rivalId) {
  await deleteDoc(doc(db, 'rivals', rivalId))
}
