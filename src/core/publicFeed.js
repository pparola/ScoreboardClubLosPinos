import { MATCH_STATUSES } from './catalog.js'
import { toMillis } from './clock.js'

export function isLiveStatus(status) {
  return status === MATCH_STATUSES.LIVE || status === MATCH_STATUSES.BREAK
}

/**
 * Filters matches by sport ('all' | 'rugby' | 'hockey'),
 * Club Los Pinos side ('all' | 'home' | 'away'), and optional category ('all' | string).
 */
export function filterPublicMatches(
  matches,
  { sport = 'all', clubSide = 'all', category = 'all' } = {}
) {
  return (matches || []).filter((m) => {
    const sportOk = sport === 'all' || m.sport === sport
    const sideOk = clubSide === 'all' || m.clubSide === clubSide
    const catOk = category === 'all' || m.category === category
    return sportOk && sideOk && catOk
  })
}

export function getAvailableCategories(matches, sport = 'all') {
  const set = new Set()
  for (const m of matches || []) {
    if (sport !== 'all' && m.sport !== sport) continue
    if (m.category) set.add(m.category)
  }
  return Array.from(set)
}

function sortByRecent(list) {
  return [...list].sort((a, b) => {
    const tA = toMillis(a.updatedAt) || toMillis(a.scheduledAt) || 0
    const tB = toMillis(b.updatedAt) || toMillis(b.scheduledAt) || 0
    return tB - tA
  })
}

/**
 * Groups matches into priority spectator sections:
 * live ('live' | 'break') -> scheduled -> finished.
 */
export function groupMatchesByStatus(matches) {
  const live = []
  const scheduled = []
  const finished = []

  for (const m of matches || []) {
    if (isLiveStatus(m.status)) live.push(m)
    else if (m.status === MATCH_STATUSES.FINISHED) finished.push(m)
    else scheduled.push(m)
  }

  return {
    live: sortByRecent(live),
    scheduled: sortByRecent(scheduled),
    finished: sortByRecent(finished)
  }
}

/**
 * Selects the ordered pool of matches for TV Mode:
 * - If live/break matches exist, returns those (for rotation).
 * - Otherwise falls back to the latest finished or scheduled match so the TV is never blank.
 */
export function pickTvMatches(matches) {
  const grouped = groupMatchesByStatus(matches)
  if (grouped.live.length > 0) return grouped.live
  if (grouped.finished.length > 0) return [grouped.finished[0]]
  if (grouped.scheduled.length > 0) return [grouped.scheduled[0]]
  return []
}

/**
 * Returns the next match ID in circular order for TV auto-rotation.
 */
export function getNextTvMatchId(tvPool, currentId) {
  if (!Array.isArray(tvPool) || tvPool.length === 0) return null
  if (tvPool.length === 1) return tvPool[0].id
  const idx = tvPool.findIndex((m) => m.id === currentId)
  if (idx === -1) return tvPool[0].id
  return tvPool[(idx + 1) % tvPool.length].id
}

/**
 * Formats an event's secondary line cleanly whether or not optional playerName was provided.
 */
export function formatEventSubtitle(event, match) {
  const team =
    event.side === 'home'
      ? match.homeTeam
      : event.side === 'away'
        ? match.awayTeam
        : 'Partido'
  const player = String(event.playerName || '').trim()
  return player ? `${team} · ${player}` : team
}
