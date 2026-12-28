import { describe, expect, it } from 'vitest'
import { SPORTS } from '@/core/catalog.js'
import {
  applyMatchEvent,
  createInitialMatchPayload,
  undoLastEvent,
  updateEventPlayer
} from '@/core/scoring.js'

describe('scoring engine', () => {
  it('places Club Los Pinos on home or away according to clubSide', () => {
    const homeMatch = createInitialMatchPayload({
      sport: SPORTS.RUGBY,
      category: 'Primera',
      clubSide: 'home',
      rivalName: 'San Marcos'
    })
    expect(homeMatch.homeTeam).toBe('Club Los Pinos')
    expect(homeMatch.awayTeam).toBe('San Marcos')
    expect(homeMatch.periodDurationMin).toBe(40)

    const awayMatch = createInitialMatchPayload({
      sport: SPORTS.HOCKEY,
      category: 'Primera',
      clubSide: 'away',
      rivalName: 'Lomas B'
    })
    expect(awayMatch.homeTeam).toBe('Lomas B')
    expect(awayMatch.awayTeam).toBe('Club Los Pinos')
    expect(awayMatch.period).toBe('Q1')
  })

  it('rejects invalid categories like Rugby infantiles', () => {
    expect(() =>
      createInitialMatchPayload({
        sport: SPORTS.RUGBY,
        category: 'M14',
        clubSide: 'home',
        rivalName: 'San Cirano'
      })
    ).toThrow(/Categoría inválida/)
  })

  it('applies Rugby scoring & cards with optional player name and undoes cleanly', () => {
    let match = createInitialMatchPayload({
      sport: SPORTS.RUGBY,
      category: 'Primera',
      clubSide: 'home',
      rivalName: 'San Marcos'
    })
    const events = []

    // 1-tap try with blank optional player
    let res = applyMatchEvent(match, { type: 'try', side: 'home' }, 1000)
    match = res.nextMatch
    events.unshift(res.event)
    expect(match.homeScore).toBe(5)
    expect(match.breakdown.home.tries).toBe(1)
    expect(res.event.playerName).toBe('')

    // Edit player after scoring
    const updatedEvents = updateEventPlayer(events, res.event.id, 'M. López')
    expect(updatedEvents[0].playerName).toBe('M. López')

    // Conversion + yellow card
    res = applyMatchEvent(match, { type: 'conversion', side: 'home', playerName: 'M. López' }, 2000)
    match = res.nextMatch
    updatedEvents.unshift(res.event)
    expect(match.homeScore).toBe(7)
    expect(match.breakdown.home.conversions).toBe(1)

    res = applyMatchEvent(match, { type: 'yellow-card', side: 'away' }, 3000)
    match = res.nextMatch
    updatedEvents.unshift(res.event)
    expect(match.cards.awayYellow).toBe(1)

    // Undo yellow card
    const undo1 = undoLastEvent(match, updatedEvents)
    expect(undo1.nextMatch.cards.awayYellow).toBe(0)
    expect(undo1.nextMatch.homeScore).toBe(7)

    // Undo conversion
    const undo2 = undoLastEvent(undo1.nextMatch, undo1.remainingEvents)
    expect(undo2.nextMatch.homeScore).toBe(5)
    expect(undo2.nextMatch.breakdown.home.conversions).toBe(0)
  })

  it('tracks Hockey quarters, goal types, green/yellow/red cards, and full-time', () => {
    let match = createInitialMatchPayload({
      sport: SPORTS.HOCKEY,
      category: 'Quinta',
      clubSide: 'away',
      rivalName: 'Lomas B'
    })
    match.period = 'Q3'
    match.clockRunning = true
    match.clockStartedAt = 1000
    const events = []

    let res = applyMatchEvent(match, { type: 'corner-goal', side: 'away', playerName: 'V. García' }, 61_000)
    match = res.nextMatch
    events.unshift(res.event)
    expect(match.awayScore).toBe(1)
    expect(match.breakdown.away.cornerGoals).toBe(1)
    expect(match.breakdown.away.byPeriod.Q3).toBe(1)
    expect(res.event.minute).toBe("Q3 01'")

    res = applyMatchEvent(match, { type: 'green-card', side: 'home' }, 121_000)
    match = res.nextMatch
    events.unshift(res.event)
    expect(match.cards.homeGreen).toBe(1)

    res = applyMatchEvent(match, { type: 'full-time' }, 181_000)
    match = res.nextMatch
    expect(match.status).toBe('finished')
    expect(match.period).toBe('FIN')
    expect(match.clockRunning).toBe(false)
    expect(match.clockAccumulatedSec).toBe(180)
  })
})
