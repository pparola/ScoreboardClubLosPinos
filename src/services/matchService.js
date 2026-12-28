import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch
} from 'firebase/firestore'
import { db } from '@/firebase/client.js'
import { MATCH_STATUSES } from '@/core/catalog.js'
import {
  adjustClockState,
  pauseClockState,
  resetClockState,
  startClockState
} from '@/core/clock.js'
import {
  applyMatchEvent,
  createInitialMatchPayload,
  undoLastEvent
} from '@/core/scoring.js'
import { createOrRefreshMatchPin } from '@/services/pinService.js'

function serializeClockStartedAt(val) {
  if (val == null) return null
  if (typeof val === 'number') return Timestamp.fromMillis(val)
  return val
}

function normalizeMatchDoc(snapshot) {
  return { id: snapshot.id, ...snapshot.data() }
}

export function subscribeMatches(onUpdate, onError) {
  const q = query(collection(db, 'matches'), orderBy('updatedAt', 'desc'))
  return onSnapshot(
    q,
    (snap) => onUpdate(snap.docs.map(normalizeMatchDoc)),
    (err) => onError && onError(err)
  )
}

export function subscribeMatch(matchId, onUpdate, onError) {
  return onSnapshot(
    doc(db, 'matches', matchId),
    (snap) => onUpdate(snap.exists() ? normalizeMatchDoc(snap) : null),
    (err) => onError && onError(err)
  )
}

export function subscribeMatchEvents(matchId, onUpdate, onError) {
  const q = query(collection(db, 'matches', matchId, 'events'), orderBy('createdAtMs', 'desc'))
  return onSnapshot(
    q,
    (snap) => onUpdate(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => onError && onError(err)
  )
}

export async function createSingleMatch(input, { createdBy = '', pinHours = 6 } = {}) {
  const payload = createInitialMatchPayload(input)
  const matchRef = doc(collection(db, 'matches'))
  const scheduledAt = input.scheduledAt ? Timestamp.fromDate(new Date(input.scheduledAt)) : serverTimestamp()

  await setDoc(matchRef, {
    ...payload,
    scheduledAt,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  })

  const pinDoc = await createOrRefreshMatchPin(matchRef.id, { createdBy, hours: pinHours })
  return { matchId: matchRef.id, pin: pinDoc.pin }
}

export async function createBatchMatches(
  { sport, categories, clubSide, rivalName, venue, tournament, scheduledAt },
  { createdBy = '', pinHours = 6 } = {}
) {
  if (!Array.isArray(categories) || categories.length === 0) {
    throw new Error('Seleccioná al menos una categoría para crear la jornada.')
  }

  const results = []
  for (const category of categories) {
    const res = await createSingleMatch(
      { sport, category, clubSide, rivalName, venue, tournament, scheduledAt },
      { createdBy, pinHours }
    )
    results.push({ ...res, category })
  }
  return results
}

export async function deleteMatch(matchId) {
  await deleteDoc(doc(db, 'matches', matchId))
}

export async function updateMatchClock(match, action, deltaSec = 0) {
  const nowMs = Date.now()
  let next = match
  if (action === 'start') {
    next = startClockState(match, nowMs)
    if (next.status === MATCH_STATUSES.SCHEDULED || next.status === MATCH_STATUSES.BREAK) {
      next.status = MATCH_STATUSES.LIVE
    }
  } else if (action === 'pause') {
    next = pauseClockState(match, nowMs)
  } else if (action === 'adjust') {
    next = adjustClockState(match, deltaSec, nowMs)
  } else if (action === 'reset') {
    next = resetClockState(match, false, nowMs)
  }

  await updateDoc(doc(db, 'matches', match.id), {
    status: next.status,
    clockRunning: next.clockRunning,
    clockStartedAt: serializeClockStartedAt(next.clockStartedAt),
    clockAccumulatedSec: next.clockAccumulatedSec,
    seq: Number(match.seq || 0) + 1,
    updatedAt: serverTimestamp()
  })
}

export async function changeMatchPeriod(match, nextPeriod) {
  const nowMs = Date.now()
  let next = { ...match, period: nextPeriod }

  if (nextPeriod === 'FIN') {
    next = pauseClockState(next, nowMs)
    next.status = MATCH_STATUSES.FINISHED
  } else if (nextPeriod === 'ET') {
    next = pauseClockState(next, nowMs)
    next.status = MATCH_STATUSES.BREAK
  } else {
    next.status = MATCH_STATUSES.LIVE
  }

  await updateDoc(doc(db, 'matches', match.id), {
    status: next.status,
    period: next.period,
    clockRunning: next.clockRunning,
    clockStartedAt: serializeClockStartedAt(next.clockStartedAt),
    clockAccumulatedSec: next.clockAccumulatedSec,
    seq: Number(match.seq || 0) + 1,
    updatedAt: serverTimestamp()
  })
}

export async function recordMatchEventAtomic(match, eventInput) {
  const nowMs = Date.now()
  const { nextMatch, event } = applyMatchEvent(match, eventInput, nowMs)

  const batch = writeBatch(db)
  const matchRef = doc(db, 'matches', match.id)
  const eventRef = doc(collection(db, 'matches', match.id, 'events'))

  batch.set(eventRef, {
    type: event.type,
    label: event.label,
    side: event.side,
    points: event.points,
    minute: event.minute,
    period: event.period,
    playerName: event.playerName,
    createdAtMs: event.createdAtMs,
    timestamp: serverTimestamp()
  })

  batch.update(matchRef, {
    status: nextMatch.status,
    period: nextMatch.period,
    clockRunning: nextMatch.clockRunning,
    clockStartedAt: serializeClockStartedAt(nextMatch.clockStartedAt),
    clockAccumulatedSec: nextMatch.clockAccumulatedSec,
    homeScore: nextMatch.homeScore,
    awayScore: nextMatch.awayScore,
    breakdown: nextMatch.breakdown,
    cards: nextMatch.cards,
    seq: nextMatch.seq,
    updatedAt: serverTimestamp()
  })

  await batch.commit()
  return { ...event, id: eventRef.id }
}

export async function updateMatchEventPlayer(matchId, eventId, playerName) {
  await updateDoc(doc(db, 'matches', matchId, 'events', eventId), {
    playerName: String(playerName || '').trim().slice(0, 80)
  })
}

export async function undoLatestMatchEventAtomic(match, events) {
  const { nextMatch, removedEvent } = undoLastEvent(match, events)
  if (!removedEvent) return null

  const batch = writeBatch(db)
  batch.delete(doc(db, 'matches', match.id, 'events', removedEvent.id))
  batch.update(doc(db, 'matches', match.id), {
    homeScore: nextMatch.homeScore,
    awayScore: nextMatch.awayScore,
    breakdown: nextMatch.breakdown,
    cards: nextMatch.cards,
    seq: nextMatch.seq,
    updatedAt: serverTimestamp()
  })

  await batch.commit()
  return removedEvent
}
