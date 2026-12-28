const CLUB_NAME = 'Club Los Pinos'
const CLUB_SHORT_NAME = 'LOS PINOS'

function toMillis(value) {
  if (value == null) return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (value instanceof Date) return value.getTime()
  if (typeof value.toMillis === 'function') return value.toMillis()
  if (typeof value.seconds === 'number') {
    return value.seconds * 1000 + Math.floor((value.nanoseconds || 0) / 1e6)
  }
  return null
}

export function computeServerClockSeconds(match, nowMs = Date.now()) {
  const base = Math.max(0, Math.floor(Number(match?.clockAccumulatedSec || 0)))
  if (!match?.clockRunning) return base
  const startedMs = toMillis(match?.clockStartedAt)
  if (startedMs == null) return base
  const elapsedSec = Math.max(0, Math.floor((nowMs - startedMs) / 1000))
  return base + elapsedSec
}

export function formatServerClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds || 0)))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function formatLedTeamName(name) {
  const clean = String(name || '').trim()
  if (!clean) return '---'
  if (clean.toLowerCase() === CLUB_NAME.toLowerCase()) return CLUB_SHORT_NAME
  return clean
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .slice(0, 12)
}

export function buildServerBoardPayload(boardId, match, { nowMs = Date.now() } = {}) {
  const serverTs = Math.floor(nowMs / 1000)

  if (!match) {
    return {
      board: String(boardId || 'default'),
      active: false,
      sport: '',
      category: '',
      status: 'idle',
      period: '',
      homeName: CLUB_SHORT_NAME,
      awayName: '',
      homeScore: 0,
      awayScore: 0,
      clockSec: 0,
      clockDisplay: '00:00',
      clockRunning: false,
      homeYellow: 0,
      awayYellow: 0,
      homeRed: 0,
      awayRed: 0,
      seq: 0,
      serverTs
    }
  }

  const clockSec = computeServerClockSeconds(match, nowMs)
  const cards = match.cards || {}

  return {
    board: String(boardId || 'default'),
    active: match.status === 'live' || match.status === 'break',
    sport: String(match.sport || ''),
    category: String(match.category || '').slice(0, 16),
    status: String(match.status || 'scheduled'),
    period: String(match.period || ''),
    homeName: formatLedTeamName(match.homeTeam),
    awayName: formatLedTeamName(match.awayTeam),
    homeScore: Number(match.homeScore || 0),
    awayScore: Number(match.awayScore || 0),
    clockSec,
    clockDisplay: formatServerClock(clockSec),
    clockRunning: Boolean(match.clockRunning),
    homeYellow: Number(cards.homeYellow || 0),
    awayYellow: Number(cards.awayYellow || 0),
    homeRed: Number(cards.homeRed || 0),
    awayRed: Number(cards.awayRed || 0),
    seq: Number(match.seq || 0),
    serverTs
  }
}

export function formatServerBoardCsv(payload) {
  return [
    payload.active ? 1 : 0,
    payload.sport || '',
    payload.period || '',
    payload.homeName || '',
    payload.homeScore ?? 0,
    payload.awayName || '',
    payload.awayScore ?? 0,
    payload.clockDisplay || '00:00',
    payload.clockRunning ? 1 : 0,
    payload.seq ?? 0
  ].join('|')
}
