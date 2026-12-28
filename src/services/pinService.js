import {
  Timestamp,
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'firebase/firestore'
import { db } from '@/firebase/client.js'
import { buildPinExpiration, generateTemporalPin } from '@/core/pin.js'

export const DEFAULT_PIN_HOURS = 6

export function subscribeMatchPins(onUpdate, onError) {
  return onSnapshot(
    collection(db, 'match_pins'),
    (snap) => {
      const map = {}
      for (const d of snap.docs) {
        map[d.id] = { matchId: d.id, ...d.data() }
      }
      onUpdate(map)
    },
    (err) => onError && onError(err)
  )
}

export async function createOrRefreshMatchPin(matchId, { createdBy = '', hours = DEFAULT_PIN_HOURS } = {}) {
  const pin = generateTemporalPin()
  const expiresAtMs = buildPinExpiration(hours)
  const payload = {
    pin,
    active: true,
    expiresAt: Timestamp.fromMillis(expiresAtMs),
    createdBy,
    updatedAt: serverTimestamp()
  }

  await setDoc(doc(db, 'match_pins', matchId), payload)
  return { matchId, pin, active: true, expiresAtMs }
}

export async function setMatchPinActive(matchId, active, { hours = DEFAULT_PIN_HOURS } = {}) {
  const patch = {
    active: Boolean(active),
    updatedAt: serverTimestamp()
  }
  if (active) {
    patch.expiresAt = Timestamp.fromMillis(buildPinExpiration(hours))
  }
  await updateDoc(doc(db, 'match_pins', matchId), patch)
}
