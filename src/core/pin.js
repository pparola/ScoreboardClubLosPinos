const PIN_REGEX = /^\d{6}$/

/**
 * Generates a 6-digit temporary operator PIN (100000..999999).
 */
export function generateTemporalPin(randomSource = null) {
  if (typeof randomSource === 'function') {
    const val = Math.floor(100000 + (Math.abs(Number(randomSource())) % 1) * 900000)
    return String(Math.min(999999, Math.max(100000, val)))
  }

  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const buf = new Uint32Array(1)
    globalThis.crypto.getRandomValues(buf)
    const pinNum = 100000 + (buf[0] % 900000)
    return String(pinNum)
  }

  return String(Math.floor(100000 + Math.random() * 900000))
}

export function isValidPinFormat(pin) {
  return PIN_REGEX.test(String(pin || '').trim())
}

export function buildPinExpiration(hours = 6, nowMs = Date.now()) {
  const safeHours = Math.max(1, Math.min(48, Number(hours || 6)))
  return nowMs + safeHours * 60 * 60 * 1000
}

export function isPinSessionValid(pinDoc, candidatePin, nowMs = Date.now()) {
  if (!pinDoc || pinDoc.active !== true) return false
  const clean = String(candidatePin || '').trim()
  if (!isValidPinFormat(clean)) return false
  if (clean !== String(pinDoc.pin || '').trim()) return false

  const expMs =
    typeof pinDoc.expiresAt === 'number'
      ? pinDoc.expiresAt
      : typeof pinDoc.expiresAt?.toMillis === 'function'
        ? pinDoc.expiresAt.toMillis()
        : null

  if (expMs == null) return false
  return nowMs < expMs
}
