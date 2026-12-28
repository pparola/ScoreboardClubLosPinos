import { describe, expect, it } from 'vitest'
import {
  filterPublicMatches,
  formatEventSubtitle,
  getAvailableCategories,
  getNextTvMatchId,
  groupMatchesByStatus,
  pickTvMatches
} from '@/core/publicFeed.js'

const SAMPLE_MATCHES = [
  {
    id: 'rugby-live',
    sport: 'rugby',
    category: 'Primera',
    clubSide: 'home',
    homeTeam: 'Club Los Pinos',
    awayTeam: 'San Marcos',
    status: 'live',
    updatedAt: 3000
  },
  {
    id: 'hockey-live-away',
    sport: 'hockey',
    category: 'Primera',
    clubSide: 'away',
    homeTeam: 'Lomas B',
    awayTeam: 'Club Los Pinos',
    status: 'live',
    updatedAt: 2000
  },
  {
    id: 'rugby-sched',
    sport: 'rugby',
    category: 'M19',
    clubSide: 'home',
    homeTeam: 'Club Los Pinos',
    awayTeam: 'San Marcos',
    status: 'scheduled',
    updatedAt: 1500
  },
  {
    id: 'hockey-done-away',
    sport: 'hockey',
    category: 'Quinta',
    clubSide: 'away',
    homeTeam: 'Lomas B',
    awayTeam: 'Club Los Pinos',
    status: 'finished',
    updatedAt: 1000
  }
]

describe('publicFeed engine (Fase 3)', () => {
  it('groups live matches first, followed by scheduled and finished', () => {
    const grouped = groupMatchesByStatus(SAMPLE_MATCHES)
    expect(grouped.live.map((m) => m.id)).toEqual(['rugby-live', 'hockey-live-away'])
    expect(grouped.scheduled.map((m) => m.id)).toEqual(['rugby-sched'])
    expect(grouped.finished.map((m) => m.id)).toEqual(['hockey-done-away'])
  })

  it('filters by sport, away condition, and category (including empty state)', () => {
    const hockeyAway = filterPublicMatches(SAMPLE_MATCHES, { sport: 'hockey', clubSide: 'away' })
    expect(hockeyAway.map((m) => m.id)).toEqual(['hockey-live-away', 'hockey-done-away'])

    const hockeyHome = filterPublicMatches(SAMPLE_MATCHES, { sport: 'hockey', clubSide: 'home' })
    expect(hockeyHome).toHaveLength(0)

    const rugbyM19 = filterPublicMatches(SAMPLE_MATCHES, { sport: 'rugby', category: 'M19' })
    expect(rugbyM19.map((m) => m.id)).toEqual(['rugby-sched'])

    expect(getAvailableCategories(SAMPLE_MATCHES, 'rugby')).toEqual(['Primera', 'M19'])
  })

  it('formats event subtitle cleanly with or without optional playerName', () => {
    const match = SAMPLE_MATCHES[0]
    expect(formatEventSubtitle({ side: 'home', playerName: 'M. López' }, match)).toBe('Club Los Pinos · M. López')
    expect(formatEventSubtitle({ side: 'away', playerName: '' }, match)).toBe('San Marcos')
  })

  it('cycles through multiple live matches on TV mode and falls back cleanly when none are live', () => {
    const livePool = pickTvMatches(SAMPLE_MATCHES)
    expect(livePool.map((m) => m.id)).toEqual(['rugby-live', 'hockey-live-away'])
    expect(getNextTvMatchId(livePool, 'rugby-live')).toBe('hockey-live-away')
    expect(getNextTvMatchId(livePool, 'hockey-live-away')).toBe('rugby-live')

    // Idle fallback when zero live matches exist
    const nonLive = SAMPLE_MATCHES.filter((m) => m.status !== 'live')
    expect(pickTvMatches(nonLive).map((m) => m.id)).toEqual(['hockey-done-away'])
    expect(pickTvMatches([])).toEqual([])
    expect(getNextTvMatchId([], null)).toBeNull()
  })
})
