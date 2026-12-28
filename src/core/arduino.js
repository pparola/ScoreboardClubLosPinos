import { CLUB_NAME, CLUB_SHORT_NAME, MATCH_STATUSES } from './catalog.js'
import { computeClockSeconds, formatClock } from './clock.js'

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

/**
 * Builds the flat, ArduinoJson-friendly (< 384 bytes) payload for an electronic LED scoreboard.
 */
export function buildBoardPayload(boardId, match, { nowMs = Date.now(), seq = null } = {}) {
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
      seq: Number(seq ?? 0),
      serverTs
    }
  }

  const clockSec = computeClockSeconds(match, nowMs)
  const cards = match.cards || {}

  return {
    board: String(boardId || 'default'),
    active: match.status === MATCH_STATUSES.LIVE || match.status === MATCH_STATUSES.BREAK,
    sport: match.sport,
    category: String(match.category || '').slice(0, 16),
    status: match.status,
    period: String(match.period || ''),
    homeName: formatLedTeamName(match.homeTeam),
    awayName: formatLedTeamName(match.awayTeam),
    homeScore: Number(match.homeScore || 0),
    awayScore: Number(match.awayScore || 0),
    clockSec,
    clockDisplay: formatClock(clockSec),
    clockRunning: Boolean(match.clockRunning),
    homeYellow: Number(cards.homeYellow || 0),
    awayYellow: Number(cards.awayYellow || 0),
    homeRed: Number(cards.homeRed || 0),
    awayRed: Number(cards.awayRed || 0),
    seq: Number(seq ?? match.seq ?? 0),
    serverTs
  }
}

/**
 * Compact pipe-delimited format (`?format=csv`) for microcontrollers with tight RAM.
 * Format: active|sport|period|homeName|homeScore|awayName|awayScore|clockDisplay|clockRunning|seq
 */
export function formatBoardCsv(payload) {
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
