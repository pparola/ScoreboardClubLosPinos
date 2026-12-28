import { describe, expect, it } from 'vitest'
import {
  buildPinExpiration,
  generateTemporalPin,
  isPinSessionValid,
  isValidPinFormat
} from '@/core/pin.js'

describe('temporal PIN helpers', () => {
  it('generates valid 6-digit PIN strings', () => {
    for (let i = 0; i < 20; i += 1) {
      const pin = generateTemporalPin()
      expect(isValidPinFormat(pin)).toBe(true)
    }
    expect(generateTemporalPin(() => 0)).toBe('100000')
    expect(generateTemporalPin(() => 0.999999)).toBe('999999')
  })

  it('validates active, matching, non-expired PIN docs and rejects revoked/expired ones', () => {
    const now = 1_700_000_000_000
    const expiresAt = buildPinExpiration(6, now)
    const pinDoc = { pin: '482915', active: true, expiresAt }

    expect(isPinSessionValid(pinDoc, '482915', now + 1000)).toBe(true)
    expect(isPinSessionValid(pinDoc, '000000', now + 1000)).toBe(false)
    expect(isPinSessionValid({ ...pinDoc, active: false }, '482915', now + 1000)).toBe(false)
    expect(isPinSessionValid(pinDoc, '482915', expiresAt + 1)).toBe(false)
  })
})
