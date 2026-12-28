import { buildServerBoardPayload, formatServerBoardCsv } from './boardPayload.js'

export function extractBoardIdFromRequest(req) {
  const queryId = req?.query?.boardId || req?.query?.board
  if (queryId && typeof queryId === 'string') {
    return queryId.trim().slice(0, 64)
  }

  const rawPath = String(req?.path || req?.url || '').split('?')[0]
  const segments = rawPath.split('/').filter(Boolean)
  const boardIdx = segments.lastIndexOf('board')
  if (boardIdx !== -1 && segments[boardIdx + 1]) {
    return decodeURIComponent(segments[boardIdx + 1]).trim().slice(0, 64)
  }
  if (segments.length > 0 && segments[segments.length - 1] !== 'board') {
    return decodeURIComponent(segments[segments.length - 1]).trim().slice(0, 64)
  }
  return 'cancha-principal'
}

export function createBoardRequestHandler({ loadMatchForBoard, now = () => Date.now() }) {
  return async function handleBoardRequest(req, res) {
    res.set('Access-Control-Allow-Origin', '*')
    res.set('Access-Control-Allow-Methods', 'GET, OPTIONS')
    res.set('Access-Control-Allow-Headers', 'Content-Type')
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate')

    const method = String(req?.method || 'GET').toUpperCase()
    if (method === 'OPTIONS') {
      res.status(204).send('')
      return
    }

    if (method !== 'GET') {
      res.status(405).json({ error: 'Method Not Allowed. Use GET.' })
      return
    }

    const boardId = extractBoardIdFromRequest(req)
    const format = String(req?.query?.format || 'json').toLowerCase()

    try {
      const match = await loadMatchForBoard(boardId)
      const payload = buildServerBoardPayload(boardId, match, { nowMs: now() })

      if (format === 'csv' || format === 'text') {
        res.set('Content-Type', 'text/plain; charset=utf-8')
        res.status(200).send(formatServerBoardCsv(payload))
        return
      }

      res.set('Content-Type', 'application/json; charset=utf-8')
      res.status(200).json(payload)
    } catch (err) {
      res.status(500).json({
        error: 'Internal error loading board payload',
        detail: err?.message || 'unknown'
      })
    }
  }
}
