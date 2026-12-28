export const CLUB_NAME = 'Club Los Pinos'
export const CLUB_SHORT_NAME = 'LOS PINOS'

export const SPORTS = Object.freeze({
  RUGBY: 'rugby',
  HOCKEY: 'hockey'
})

export const SPORT_LABELS = Object.freeze({
  rugby: 'Rugby',
  hockey: 'Hockey'
})

/**
 * Official Club Los Pinos categories:
 * - Rugby: M15 and above (no infantiles).
 * - Hockey: all divisions.
 */
export const CATEGORIES = Object.freeze({
  rugby: Object.freeze([
    'M15',
    'M16',
    'M17',
    'M19',
    'Preintermedia B',
    'Preintermedia A',
    'Intermedia',
    'Primera',
    'Veteranos'
  ]),
  hockey: Object.freeze([
    'Décima',
    'Novena',
    'Octava',
    'Séptima',
    'Sexta',
    'Quinta',
    'Intermedia',
    'Primera',
    'Cuarta',
    'Mamis'
  ])
})

export const PERIODS = Object.freeze({
  rugby: Object.freeze(['1T', 'ET', '2T', 'FIN']),
  hockey: Object.freeze(['Q1', 'Q2', 'ET', 'Q3', 'Q4', 'SO', 'FIN'])
})

export const MATCH_STATUSES = Object.freeze({
  SCHEDULED: 'scheduled',
  LIVE: 'live',
  BREAK: 'break',
  FINISHED: 'finished'
})

export const USER_ROLES = Object.freeze({
  ADMIN: 'admin',
  OP_RUGBY: 'op_rugby',
  OP_HOCKEY: 'op_hockey',
  OP_GENERAL: 'op_general'
})

export const EVENT_DEFINITIONS = Object.freeze({
  // Rugby scoring
  try: { sport: 'rugby', label: 'Try', points: 5, breakdownKey: 'tries', card: null },
  conversion: { sport: 'rugby', label: 'Conversión', points: 2, breakdownKey: 'conversions', card: null },
  penalty: { sport: 'rugby', label: 'Penal', points: 3, breakdownKey: 'penalties', card: null },
  'drop-goal': { sport: 'rugby', label: 'Drop', points: 3, breakdownKey: 'drops', card: null },
  'penalty-try': { sport: 'rugby', label: 'Try Penal', points: 7, breakdownKey: 'penaltyTries', card: null },

  // Hockey scoring
  goal: { sport: 'hockey', label: 'Gol de Jugada', points: 1, breakdownKey: 'fieldGoals', card: null },
  'corner-goal': { sport: 'hockey', label: 'Gol Córner Corto', points: 1, breakdownKey: 'cornerGoals', card: null },
  'penalty-stroke': { sport: 'hockey', label: 'Gol de Penal', points: 1, breakdownKey: 'penaltyStrokes', card: null },

  // Discipline
  'green-card': { sport: 'hockey', label: "Tarjeta Verde (2')", points: 0, breakdownKey: null, card: 'green' },
  'yellow-card': { sport: 'both', label: 'Tarjeta Amarilla', points: 0, breakdownKey: null, card: 'yellow' },
  'red-card': { sport: 'both', label: 'Tarjeta Roja', points: 0, breakdownKey: null, card: 'red' },

  // Period markers
  'period-start': { sport: 'both', label: 'Inicio de período', points: 0, breakdownKey: null, card: null },
  'period-end': { sport: 'both', label: 'Fin de período', points: 0, breakdownKey: null, card: null },
  'full-time': { sport: 'both', label: 'Final del partido', points: 0, breakdownKey: null, card: null }
})

export function isValidSport(sport) {
  return sport === SPORTS.RUGBY || sport === SPORTS.HOCKEY
}

export function isValidCategory(sport, category) {
  if (!isValidSport(sport)) return false
  return CATEGORIES[sport].includes(category)
}

export function getDefaultPeriodDuration(sport, category) {
  if (sport === SPORTS.HOCKEY) {
    if (['Décima', 'Novena', 'Octava'].includes(category)) return 12
    return 15
  }
  if (sport === SPORTS.RUGBY) {
    if (['M15', 'M16', 'Veteranos'].includes(category)) return 30
    if (['M17', 'M19'].includes(category)) return 35
    return 40
  }
  return 40
}

export function getInitialPeriod(sport) {
  return sport === SPORTS.HOCKEY ? 'Q1' : '1T'
}

export function getEventDefinition(sport, type) {
  const def = EVENT_DEFINITIONS[type]
  if (!def) return null
  if (def.sport !== 'both' && def.sport !== sport) return null
  return def
}

export function canRoleOperateSport(role, sport) {
  if (role === USER_ROLES.ADMIN || role === USER_ROLES.OP_GENERAL) return isValidSport(sport)
  if (role === USER_ROLES.OP_RUGBY) return sport === SPORTS.RUGBY
  if (role === USER_ROLES.OP_HOCKEY) return sport === SPORTS.HOCKEY
  return false
}
