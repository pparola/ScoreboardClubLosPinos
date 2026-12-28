import { SPORTS } from './catalog.js'

/**
 * Converts a Firestore Timestamp, Date, number (ms), or null to epoch ms.
 */
export function toMillis(value) {
  if (value == null) return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (value instanceof Date) return value.getTime()
  if (typeof value.toMillis === 'function') return value.toMillis()
  if (typeof value.seconds === 'number') {
    return value.seconds * 1000 + Math.floor((value.nanoseconds || 0) / 1e6)
  }
  return null
}

/**
 * Computes current live clock seconds from synced Firestore fields
 * without requiring per-second database writes.
 */
export function computeClockSeconds(match, nowMs = Date.now()) {
  const base = Math.max(0, Math.floor(Number(match?.clockAccumulatedSec || 0)))
  if (!match?.clockRunning) return base
  const startedMs = toMillis(match?.clockStartedAt)
  if (startedMs == null) return base
  const elapsedSec = Math.max(0, Math.floor((nowMs - startedMs) / 1000))
  return base + elapsedSec
}

export function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds || 0)))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function formatEventMinute(sport, period, clockSec) {
  const mins = Math.max(0, Math.floor(Number(clockSec || 0) / 60))
  if (sport === SPORTS.HOCKEY) {
    const p = period || 'Q1'
    return `${p} ${String(mins).padStart(2, '0')}'`
  }
  return `${mins}'`
}

export function startClockState(match, nowMs = Date.now()) {
  if (match.clockRunning) return { ...match }
  return {
    ...match,
    clockRunning: true,
    clockStartedAt: nowMs
  }
}

export function pauseClockState(match, nowMs = Date.now()) {
  if (!match.clockRunning) return { ...match }
  const current = computeClockSeconds(match, nowMs)
  return {
    ...match,
    clockRunning: false,
    clockStartedAt: null,
    clockAccumulatedSec: current
  }
}

export function adjustClockState(match, deltaSec, nowMs = Date.now()) {
  const current = computeClockSeconds(match, nowMs)
  const nextSec = Math.max(0, current + Math.trunc(Number(deltaSec || 0)))
  return {
    ...match,
    clockAccumulatedSec: nextSec,
    clockStartedAt: match.clockRunning ? nowMs : null
  }
}

export function resetClockState(match, running = false, nowMs = Date.now()) {
  return {
    ...match,
    clockAccumulatedSec: 0,
    clockRunning: Boolean(running),
    clockStartedAt: running ? nowMs : null
  }
}
