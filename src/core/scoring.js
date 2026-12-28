import {
  CLUB_NAME,
  MATCH_STATUSES,
  SPORTS,
  getDefaultPeriodDuration,
  getEventDefinition,
  getInitialPeriod,
  isValidCategory,
  isValidSport
} from './catalog.js'
import { computeClockSeconds, formatEventMinute, pauseClockState } from './clock.js'

export function createEmptyBreakdown(sport) {
  if (sport === SPORTS.HOCKEY) {
    return {
      home: { fieldGoals: 0, cornerGoals: 0, penaltyStrokes: 0, byPeriod: { Q1: 0, Q2: 0, Q3: 0, Q4: 0, SO: 0 } },
      away: { fieldGoals: 0, cornerGoals: 0, penaltyStrokes: 0, byPeriod: { Q1: 0, Q2: 0, Q3: 0, Q4: 0, SO: 0 } }
    }
  }
  return {
    home: { tries: 0, conversions: 0, penalties: 0, drops: 0, penaltyTries: 0 },
    away: { tries: 0, conversions: 0, penalties: 0, drops: 0, penaltyTries: 0 }
  }
}

export function createEmptyCards(sport) {
  if (sport === SPORTS.HOCKEY) {
    return {
      homeGreen: 0,
      awayGreen: 0,
      homeYellow: 0,
      awayYellow: 0,
      homeRed: 0,
      awayRed: 0
    }
  }
  return {
    homeYellow: 0,
    awayYellow: 0,
    homeRed: 0,
    awayRed: 0
  }
}

function cloneBreakdown(sport, breakdown) {
  const base = createEmptyBreakdown(sport)
  if (!breakdown) return base
  return {
    home: {
      ...base.home,
      ...(breakdown.home || {}),
      ...(sport === SPORTS.HOCKEY
        ? { byPeriod: { ...base.home.byPeriod, ...(breakdown.home?.byPeriod || {}) } }
        : {})
    },
    away: {
      ...base.away,
      ...(breakdown.away || {}),
      ...(sport === SPORTS.HOCKEY
        ? { byPeriod: { ...base.away.byPeriod, ...(breakdown.away?.byPeriod || {}) } }
        : {})
    }
  }
}

/**
 * Creates a clean initial Firestore-ready match object with Club Los Pinos
 * automatically placed on home or away based on `clubSide`.
 */
export function createInitialMatchPayload({
  sport,
  category,
  clubSide = 'home',
  rivalName,
  venue = '',
  tournament = '',
  scheduledAt = null,
  periodDurationMin = null
}) {
  if (!isValidSport(sport)) {
    throw new Error(`Deporte inválido: ${sport}`)
  }
  if (!isValidCategory(sport, category)) {
    throw new Error(`Categoría inválida "${category}" para ${sport}`)
  }
  if (clubSide !== 'home' && clubSide !== 'away') {
    throw new Error(`Condición clubSide inválida: ${clubSide}`)
  }
  const cleanRival = String(rivalName || '').trim()
  if (!cleanRival) {
    throw new Error('El nombre del club rival es obligatorio')
  }

  const isClubHome = clubSide === 'home'
  return {
    sport,
    category,
    clubSide,
    homeTeam: isClubHome ? CLUB_NAME : cleanRival,
    awayTeam: isClubHome ? cleanRival : CLUB_NAME,
    venue: String(venue || '').trim() || (isClubHome ? CLUB_NAME : `Sede ${cleanRival}`),
    tournament: String(tournament || '').trim(),
    scheduledAt,
    status: MATCH_STATUSES.SCHEDULED,
    period: getInitialPeriod(sport),
    periodDurationMin: periodDurationMin || getDefaultPeriodDuration(sport, category),
    clockRunning: false,
    clockStartedAt: null,
    clockAccumulatedSec: 0,
    homeScore: 0,
    awayScore: 0,
    breakdown: createEmptyBreakdown(sport),
    cards: createEmptyCards(sport),
    seq: 1
  }
}

function cardFieldFor(side, card) {
  const prefix = side === 'home' ? 'home' : 'away'
  if (card === 'green') return `${prefix}Green`
  if (card === 'yellow') return `${prefix}Yellow`
  if (card === 'red') return `${prefix}Red`
  return null
}

/**
 * Pure event reducer: applies a scoring, discipline, or period event to a match.
 * Player name / jersey number is strictly optional.
 */
export function applyMatchEvent(match, eventInput, nowMs = Date.now()) {
  const def = getEventDefinition(match.sport, eventInput?.type)
  if (!def) {
    throw new Error(`Evento "${eventInput?.type}" no soportado para ${match.sport}`)
  }

  const isPeriodMarker = ['period-start', 'period-end', 'full-time'].includes(eventInput.type)
  const side = isPeriodMarker ? 'match' : eventInput.side
  if (!isPeriodMarker && side !== 'home' && side !== 'away') {
    throw new Error(`Lado inválido "${side}" para evento ${eventInput.type}`)
  }

  const clockSec = computeClockSeconds(match, nowMs)
  const period = eventInput.period || match.period || getInitialPeriod(match.sport)
  const minute = eventInput.minute || formatEventMinute(match.sport, period, clockSec)
  const playerName = String(eventInput.playerName || '').trim().slice(0, 80)

  let nextMatch = {
    ...match,
    breakdown: cloneBreakdown(match.sport, match.breakdown),
    cards: { ...createEmptyCards(match.sport), ...(match.cards || {}) },
    seq: Number(match.seq || 0) + 1
  }

  if (def.points > 0) {
    if (side === 'home') nextMatch.homeScore = Number(match.homeScore || 0) + def.points
    else nextMatch.awayScore = Number(match.awayScore || 0) + def.points

    if (def.breakdownKey) {
      nextMatch.breakdown[side][def.breakdownKey] =
        Number(nextMatch.breakdown[side][def.breakdownKey] || 0) + 1
    }

    if (match.sport === SPORTS.HOCKEY && nextMatch.breakdown[side].byPeriod) {
      const pKey = Object.prototype.hasOwnProperty.call(nextMatch.breakdown[side].byPeriod, period)
        ? period
        : 'Q1'
      nextMatch.breakdown[side].byPeriod[pKey] =
        Number(nextMatch.breakdown[side].byPeriod[pKey] || 0) + def.points
    }
  }

  if (def.card) {
    const field = cardFieldFor(side, def.card)
    if (field) {
      nextMatch.cards[field] = Number(nextMatch.cards[field] || 0) + 1
    }
  }

  if (eventInput.type === 'full-time') {
    nextMatch = pauseClockState(nextMatch, nowMs)
    nextMatch.status = MATCH_STATUSES.FINISHED
    nextMatch.period = 'FIN'
  } else if (eventInput.type === 'period-end') {
    nextMatch = pauseClockState(nextMatch, nowMs)
    if (eventInput.nextPeriod) nextMatch.period = eventInput.nextPeriod
    nextMatch.status = eventInput.nextPeriod === 'ET' ? MATCH_STATUSES.BREAK : nextMatch.status
  } else if (eventInput.type === 'period-start') {
    nextMatch.period = period
    nextMatch.status = MATCH_STATUSES.LIVE
  }

  const event = {
    id: eventInput.id || `evt-${nowMs}-${nextMatch.seq}`,
    type: eventInput.type,
    label: def.label,
    side,
    points: def.points,
    minute,
    period,
    playerName,
    createdAtMs: nowMs
  }

  return { nextMatch, event }
}

/**
 * Reverts the most recent event from `events` (index 0 = newest) and recalculates
 * score, breakdown, and cards safely (never below zero).
 */
export function undoLastEvent(match, events) {
  if (!Array.isArray(events) || events.length === 0) {
    return { nextMatch: { ...match }, removedEvent: null, remainingEvents: [] }
  }

  const [last, ...remainingEvents] = events
  const def = getEventDefinition(match.sport, last.type)
  const nextMatch = {
    ...match,
    breakdown: cloneBreakdown(match.sport, match.breakdown),
    cards: { ...createEmptyCards(match.sport), ...(match.cards || {}) },
    seq: Number(match.seq || 0) + 1
  }

  if (def && def.points > 0 && (last.side === 'home' || last.side === 'away')) {
    if (last.side === 'home') {
      nextMatch.homeScore = Math.max(0, Number(match.homeScore || 0) - def.points)
    } else {
      nextMatch.awayScore = Math.max(0, Number(match.awayScore || 0) - def.points)
    }

    if (def.breakdownKey) {
      nextMatch.breakdown[last.side][def.breakdownKey] = Math.max(
        0,
        Number(nextMatch.breakdown[last.side][def.breakdownKey] || 0) - 1
      )
    }

    if (match.sport === SPORTS.HOCKEY && nextMatch.breakdown[last.side].byPeriod) {
      const pKey = Object.prototype.hasOwnProperty.call(nextMatch.breakdown[last.side].byPeriod, last.period)
        ? last.period
        : 'Q1'
      nextMatch.breakdown[last.side].byPeriod[pKey] = Math.max(
        0,
        Number(nextMatch.breakdown[last.side].byPeriod[pKey] || 0) - def.points
      )
    }
  }

  if (def && def.card && (last.side === 'home' || last.side === 'away')) {
    const field = cardFieldFor(last.side, def.card)
    if (field) {
      nextMatch.cards[field] = Math.max(0, Number(nextMatch.cards[field] || 0) - 1)
    }
  }

  return { nextMatch, removedEvent: last, remainingEvents }
}

/**
 * Allows filling or updating the optional scorer/player name after a 1-tap score.
 */
export function updateEventPlayer(events, eventId, playerName) {
  const cleanName = String(playerName || '').trim().slice(0, 80)
  return (events || []).map((ev) => (ev.id === eventId ? { ...ev, playerName: cleanName } : ev))
}
