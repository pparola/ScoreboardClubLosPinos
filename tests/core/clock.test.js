import { describe, expect, it } from 'vitest'
import {
  adjustClockState,
  computeClockSeconds,
  formatClock,
  formatEventMinute,
  pauseClockState,
  resetClockState,
  startClockState
} from '@/core/clock.js'

describe('clock', () => {
  it('computes live seconds from accumulated + elapsed without per-second writes', () => {
    const startMs = 1_700_000_000_000
    const runningMatch = startClockState({ clockRunning: false, clockStartedAt: null, clockAccumulatedSec: 120 }, startMs)
    expect(computeClockSeconds(runningMatch, startMs + 65_000)).toBe(185)
    expect(formatClock(185)).toBe('03:05')

    const paused = pauseClockState(runningMatch, startMs + 65_000)
    expect(paused.clockRunning).toBe(false)
    expect(paused.clockStartedAt).toBeNull()
    expect(paused.clockAccumulatedSec).toBe(185)
    expect(computeClockSeconds(paused, startMs + 999_000)).toBe(185)
  })

  it('supports Firestore Timestamp-like objects and safe clock adjustments', () => {
    const baseSec = 1_700_000_000
    const match = {
      clockRunning: true,
      clockStartedAt: { toMillis: () => baseSec * 1000 },
      clockAccumulatedSec: 30
    }
    expect(computeClockSeconds(match, (baseSec + 15) * 1000)).toBe(45)

    const minusOneMin = adjustClockState(match, -60, (baseSec + 15) * 1000)
    expect(minusOneMin.clockAccumulatedSec).toBe(0)
    expect(minusOneMin.clockStartedAt).toBe((baseSec + 15) * 1000)

    const plusOneMin = adjustClockState(minusOneMin, 60, (baseSec + 15) * 1000)
    expect(plusOneMin.clockAccumulatedSec).toBe(60)

    const reset = resetClockState(plusOneMin, false, (baseSec + 20) * 1000)
    expect(reset.clockAccumulatedSec).toBe(0)
    expect(reset.clockRunning).toBe(false)
  })

  it('formats event minutes for Rugby and Hockey', () => {
    expect(formatEventMinute('rugby', '2T', 3725)).toBe("62'")
    expect(formatEventMinute('hockey', 'Q3', 520)).toBe("Q3 08'")
  })
})
