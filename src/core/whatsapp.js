import { CLUB_NAME, MATCH_STATUSES, SPORT_LABELS } from './catalog.js'
import { computeClockSeconds, formatClock } from './clock.js'

function trimTrailingSlash(url) {
  return String(url || '').replace(/\/+$/, '')
}

export function formatMatchShareText(match, { baseUrl = 'https://lospinos-vivo.web.app', nowMs = Date.now() } = {}) {
  const sportLabel = SPORT_LABELS[match.sport] || String(match.sport || '').toUpperCase()
  const sideLabel = match.clubSide === 'home' ? 'Local' : 'Visitante'
  const statusLine =
    match.status === MATCH_STATUSES.FINISHED
      ? 'FINAL'
      : match.status === MATCH_STATUSES.SCHEDULED
        ? 'Próximo'
        : `${match.period || ''} ${formatClock(computeClockSeconds(match, nowMs))}`.trim()

  const lines = [
    `${CLUB_NAME} · ${sportLabel} ${match.category} (${sideLabel})`,
    `${match.homeTeam} ${match.homeScore ?? 0} - ${match.awayScore ?? 0} ${match.awayTeam}`,
    `Estado: ${statusLine}`
  ]

  if (match.id) {
    lines.push(`Seguilo en vivo: ${trimTrailingSlash(baseUrl)}/partido/${match.id}`)
  }

  return lines.join('\n')
}

export function formatOperatorInviteText(match, pin, { baseUrl = 'https://lospinos-vivo.web.app' } = {}) {
  const sportLabel = SPORT_LABELS[match.sport] || String(match.sport || '').toUpperCase()
  const sideLabel = match.clubSide === 'home' ? 'Local' : 'Visitante'
  const url = `${trimTrailingSlash(baseUrl)}/operador/${match.id}`

  return [
    `Operador Scoreboard · ${CLUB_NAME}`,
    `${sportLabel} ${match.category} (${sideLabel}): ${match.homeTeam} vs ${match.awayTeam}`,
    `Link directo: ${url}`,
    `PIN temporal: ${pin}`
  ].join('\n')
}

export function buildWhatsAppShareUrl(text) {
  return `https://wa.me/?text=${encodeURIComponent(String(text || ''))}`
}
