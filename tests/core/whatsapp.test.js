import { describe, expect, it } from 'vitest'
import {
  buildWhatsAppShareUrl,
  formatMatchShareText,
  formatOperatorInviteText
} from '@/core/whatsapp.js'

describe('whatsapp formatting', () => {
  const sampleMatch = {
    id: 'rugby-primera-1',
    sport: 'rugby',
    category: 'Primera',
    clubSide: 'home',
    homeTeam: 'Club Los Pinos',
    awayTeam: 'San Marcos',
    status: 'live',
    period: '2T',
    homeScore: 19,
    awayScore: 14,
    clockRunning: false,
    clockAccumulatedSec: 3725
  }

  it('formats live match results and deep link to lospinos-vivo.web.app', () => {
    const text = formatMatchShareText(sampleMatch)
    expect(text).toContain('Club Los Pinos · Rugby Primera (Local)')
    expect(text).toContain('Club Los Pinos 19 - 14 San Marcos')
    expect(text).toContain('2T 62:05')
    expect(text).toContain('https://lospinos-vivo.web.app/partido/rugby-primera-1')
    expect(buildWhatsAppShareUrl(text)).toMatch(/^https:\/\/wa\.me\/\?text=/)
  })

  it('formats operator invite message with direct link and temporal PIN', () => {
    const text = formatOperatorInviteText(sampleMatch, '482915')
    expect(text).toContain('https://lospinos-vivo.web.app/operador/rugby-primera-1')
    expect(text).toContain('PIN temporal: 482915')
  })
})
