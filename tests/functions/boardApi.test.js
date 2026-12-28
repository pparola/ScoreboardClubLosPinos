import { describe, expect, it, vi } from 'vitest'
import { createBoardRequestHandler, extractBoardIdFromRequest } from '../../functions/lib/boardHandler.js'
import { buildServerBoardPayload, formatServerBoardCsv } from '../../functions/lib/boardPayload.js'
import { buildBoardPayload, formatBoardCsv } from '@/core/arduino.js'
import { normalizeBoardSlug } from '@/services/boardService.js'

function createMockResponse() {
  const headers = {}
  const res = {
    statusCode: 200,
    headers,
    body: null,
    set: vi.fn((k, v) => {
      headers[k.toLowerCase()] = v
      return res
    }),
    status: vi.fn((code) => {
      res.statusCode = code
      return res
    }),
    json: vi.fn((payload) => {
      res.body = payload
      return res
    }),
    send: vi.fn((payload) => {
      res.body = payload
      return res
    })
  }
  return res
}

describe('Fase 4 — Arduino Board API (boardHandler + boardPayload)', () => {
  const fixedNowMs = 1_798_468_800_000

  const sampleLiveMatch = {
    id: 'rugby-1',
    sport: 'rugby',
    category: 'Primera',
    status: 'live',
    period: '1T',
    homeTeam: 'Club Los Pinos',
    awayTeam: 'San Marcos',
    homeScore: 14,
    awayScore: 7,
    clockRunning: true,
    clockStartedAt: fixedNowMs - 1_385_000,
    clockAccumulatedSec: 0,
    cards: { homeYellow: 1, awayYellow: 0, homeRed: 0, awayRed: 0 },
    seq: 18
  }

  it('extracts boardId cleanly from path or query', () => {
    expect(extractBoardIdFromRequest({ path: '/api/board/cancha-principal' })).toBe('cancha-principal')
    expect(extractBoardIdFromRequest({ path: '/cancha-hockey' })).toBe('cancha-hockey')
    expect(extractBoardIdFromRequest({ path: '/api/board', query: { boardId: 'cancha-2' } })).toBe('cancha-2')
  })

  it('returns flat JSON (< 384B) with server-computed clock, CORS, and no-store headers for live match', async () => {
    const handler = createBoardRequestHandler({
      loadMatchForBoard: vi.fn(async () => sampleLiveMatch),
      now: () => fixedNowMs
    })
    const res = createMockResponse()

    await handler({ method: 'GET', path: '/api/board/cancha-principal', query: {} }, res)

    expect(res.statusCode).toBe(200)
    expect(res.headers['access-control-allow-origin']).toBe('*')
    expect(res.headers['cache-control']).toContain('no-store')
    expect(res.headers['content-type']).toContain('application/json')
    expect(res.body.active).toBe(true)
    expect(res.body.clockSec).toBe(1385)
    expect(res.body.clockDisplay).toBe('23:05')
    expect(res.body.homeName).toBe('LOS PINOS')
    expect(res.body.awayName).toBe('SAN MARCOS')
    expect(Buffer.byteLength(JSON.stringify(res.body), 'utf8')).toBeLessThan(384)

    // Parity check with frontend src/core/arduino.js
    expect(res.body).toEqual(buildBoardPayload('cancha-principal', sampleLiveMatch, { nowMs: fixedNowMs }))
  })

  it('returns compact pipe-delimited CSV (< 80B) when ?format=csv is requested', async () => {
    const handler = createBoardRequestHandler({
      loadMatchForBoard: vi.fn(async () => sampleLiveMatch),
      now: () => fixedNowMs
    })
    const res = createMockResponse()

    await handler({ method: 'GET', path: '/api/board/cancha-principal', query: { format: 'csv' } }, res)

    expect(res.statusCode).toBe(200)
    expect(res.headers['content-type']).toContain('text/plain')
    expect(res.body).toBe('1|rugby|1T|LOS PINOS|14|SAN MARCOS|7|23:05|1|18')
    expect(Buffer.byteLength(res.body, 'utf8')).toBeLessThan(80)

    const frontendCsv = formatBoardCsv(buildBoardPayload('cancha-principal', sampleLiveMatch, { nowMs: fixedNowMs }))
    expect(res.body).toBe(frontendCsv)
  })

  it('returns HTTP 200 safe idle payload when board is unassigned or unknown', async () => {
    const handler = createBoardRequestHandler({
      loadMatchForBoard: vi.fn(async () => null),
      now: () => fixedNowMs
    })
    const res = createMockResponse()

    await handler({ method: 'GET', path: '/api/board/cancha-hockey', query: {} }, res)

    expect(res.statusCode).toBe(200)
    expect(res.body.active).toBe(false)
    expect(res.body.status).toBe('idle')
    expect(res.body.homeName).toBe('LOS PINOS')
    expect(res.body.homeScore).toBe(0)
    expect(res.body.clockDisplay).toBe('00:00')
    expect(formatServerBoardCsv(buildServerBoardPayload('cancha-hockey', null, { nowMs: fixedNowMs }))).toBe(
      '0|||LOS PINOS|0||0|00:00|0|0'
    )
  })

  it('handles OPTIONS preflight (204) and rejects non-GET methods (405)', async () => {
    const handler = createBoardRequestHandler({
      loadMatchForBoard: vi.fn(async () => null),
      now: () => fixedNowMs
    })

    const optRes = createMockResponse()
    await handler({ method: 'OPTIONS', path: '/api/board/cancha-principal', query: {} }, optRes)
    expect(optRes.statusCode).toBe(204)
    expect(optRes.headers['access-control-allow-origin']).toBe('*')

    const postRes = createMockResponse()
    await handler({ method: 'POST', path: '/api/board/cancha-principal', query: {} }, postRes)
    expect(postRes.statusCode).toBe(405)
  })

  it('normalizes physical board names into clean URL-safe slugs', () => {
    expect(normalizeBoardSlug('Cancha 2 Rugby')).toBe('cancha-2-rugby')
    expect(normalizeBoardSlug('  Cancha Sintético #1  ')).toBe('cancha-sintetico-1')
  })
})
