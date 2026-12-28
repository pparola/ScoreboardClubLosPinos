import { describe, expect, it } from 'vitest'
import { buildBoardPayload, formatBoardCsv } from '@/core/arduino.js'

describe('arduino board serializer', () => {
  it('builds a compact (< 384B, flat) JSON payload and pipe-delimited CSV (< 80B) for live matches', () => {
    const nowMs = 1_798_468_800_000
    const match = {
      sport: 'rugby',
      category: 'Primera',
      status: 'live',
      period: '1T',
      homeTeam: 'Club Los Pinos',
      awayTeam: 'San Marcos',
      homeScore: 14,
      awayScore: 7,
      clockRunning: true,
      clockStartedAt: nowMs - 1_385_000,
      clockAccumulatedSec: 0,
      cards: { homeYellow: 1, awayYellow: 0, homeRed: 0, awayRed: 0 },
      seq: 18
    }

    const payload = buildBoardPayload('cancha-principal', match, { nowMs })
    expect(payload).toEqual({
      board: 'cancha-principal',
      active: true,
      sport: 'rugby',
      category: 'Primera',
      status: 'live',
      period: '1T',
      homeName: 'LOS PINOS',
      awayName: 'SAN MARCOS',
      homeScore: 14,
      awayScore: 7,
      clockSec: 1385,
      clockDisplay: '23:05',
      clockRunning: true,
      homeYellow: 1,
      awayYellow: 0,
      homeRed: 0,
      awayRed: 0,
      seq: 18,
      serverTs: 1_798_468_800
    })

    const jsonBytes = Buffer.byteLength(JSON.stringify(payload), 'utf8')
    expect(jsonBytes).toBeLessThan(384)

    const csv = formatBoardCsv(payload)
    expect(csv).toBe('1|rugby|1T|LOS PINOS|14|SAN MARCOS|7|23:05|1|18')
    expect(Buffer.byteLength(csv, 'utf8')).toBeLessThan(80)
  })

  it('builds a safe idle payload when no match is assigned to the physical board', () => {
    const payload = buildBoardPayload('cancha-hockey', null, { nowMs: 1_798_468_800_000 })
    expect(payload.active).toBe(false)
    expect(payload.status).toBe('idle')
    expect(payload.homeName).toBe('LOS PINOS')
    expect(formatBoardCsv(payload)).toBe('0|||LOS PINOS|0||0|00:00|0|0')
  })
})
