import { describe, it, expect } from 'vitest'
import {
  getSessionEndTime,
  isSessionPastEnd,
  getDerivedSessionStatus,
  getHighlightSessionId,
  canShowJoinButton,
  JOIN_BUTTON_GRACE_MS,
} from '@/app/lib/session-status'

// Anchor "now" to a stable instant for deterministic tests
const NOW = new Date('2026-01-15T12:00:00.000Z').getTime()

function sessionAt(minutesFromNow: number, duration: number, status: string = 'scheduled') {
  return {
    scheduledAt: new Date(NOW + minutesFromNow * 60 * 1000),
    duration,
    status,
  }
}

describe('getSessionEndTime', () => {
  it('adds duration in minutes to scheduledAt', () => {
    const s = sessionAt(0, 60)
    expect(getSessionEndTime(s)).toBe(NOW + 60 * 60 * 1000)
  })

  it('accepts ISO string scheduledAt', () => {
    const s = { scheduledAt: new Date(NOW).toISOString(), duration: 30 }
    expect(getSessionEndTime(s)).toBe(NOW + 30 * 60 * 1000)
  })

  it('treats missing duration as zero', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(getSessionEndTime({ scheduledAt: new Date(NOW), duration: undefined as any })).toBe(NOW)
  })
})

describe('isSessionPastEnd', () => {
  it('returns false for a session starting in the future', () => {
    expect(isSessionPastEnd(sessionAt(10, 60), NOW)).toBe(false)
  })

  it('returns false for a session in progress (not yet ended)', () => {
    expect(isSessionPastEnd(sessionAt(-10, 60), NOW)).toBe(false)
  })

  it('returns true when scheduledAt + duration has elapsed', () => {
    expect(isSessionPastEnd(sessionAt(-90, 60), NOW)).toBe(true)
  })

  it('returns true at the exact end instant', () => {
    expect(isSessionPastEnd(sessionAt(-60, 60), NOW)).toBe(true)
  })
})

describe('getDerivedSessionStatus', () => {
  it('keeps cancelled as cancelled even when past end', () => {
    expect(getDerivedSessionStatus(sessionAt(-90, 60, 'cancelled'), NOW)).toBe('cancelled')
  })

  it('keeps completed as completed', () => {
    expect(getDerivedSessionStatus(sessionAt(10, 60, 'completed'), NOW)).toBe('completed')
  })

  it('flips scheduled → completed once end time has passed', () => {
    expect(getDerivedSessionStatus(sessionAt(-120, 60, 'scheduled'), NOW)).toBe('completed')
  })

  it('flips in_progress → completed once end time has passed', () => {
    expect(getDerivedSessionStatus(sessionAt(-120, 60, 'in_progress'), NOW)).toBe('completed')
  })

  it('keeps in_progress when still inside duration window', () => {
    expect(getDerivedSessionStatus(sessionAt(-10, 60, 'in_progress'), NOW)).toBe('in_progress')
  })

  it('keeps scheduled for future sessions', () => {
    expect(getDerivedSessionStatus(sessionAt(30, 60, 'scheduled'), NOW)).toBe('scheduled')
  })
})

describe('getHighlightSessionId', () => {
  function idSessionAt(id: string, minutesFromNow: number, duration: number, status: string = 'scheduled') {
    return { id, ...sessionAt(minutesFromNow, duration, status) }
  }

  it('returns null for an empty list', () => {
    expect(getHighlightSessionId([], NOW)).toBeNull()
  })

  it('highlights the soonest upcoming session', () => {
    const sessions = [
      idSessionAt('tomorrow', 24 * 60, 60),
      idSessionAt('today', 8 * 60, 60),
      idSessionAt('later-today', 10 * 60, 60),
    ]
    expect(getHighlightSessionId(sessions, NOW)).toBe('today')
  })

  it('prefers a live-now session over a future one', () => {
    const sessions = [
      idSessionAt('upcoming', 120, 60),
      idSessionAt('live', -10, 60, 'scheduled'),
    ]
    expect(getHighlightSessionId(sessions, NOW)).toBe('live')
  })

  it('skips completed sessions and rolls forward to the next', () => {
    const sessions = [
      idSessionAt('done', -120, 60, 'scheduled'), // past end → derives completed
      idSessionAt('next', 60, 60),
    ]
    expect(getHighlightSessionId(sessions, NOW)).toBe('next')
  })

  it('never highlights cancelled/rejected/postponed/requested sessions', () => {
    const sessions = [
      idSessionAt('cancelled', 30, 60, 'cancelled'),
      idSessionAt('rejected', 40, 60, 'rejected'),
      idSessionAt('postponed', 50, 60, 'postponed'),
      idSessionAt('requested', 60, 60, 'requested'),
    ]
    expect(getHighlightSessionId(sessions, NOW)).toBeNull()
  })

  it('returns null when every session is already completed', () => {
    const sessions = [
      idSessionAt('a', -300, 60, 'scheduled'),
      idSessionAt('b', -120, 60, 'completed'),
    ]
    expect(getHighlightSessionId(sessions, NOW)).toBeNull()
  })
})

describe('canShowJoinButton (currently always-on per product request)', () => {
  it('still exposes the grace constant for when gating is re-enabled', () => {
    expect(JOIN_BUTTON_GRACE_MS).toBe(60 * 60 * 1000)
  })

  it('returns true for upcoming sessions', () => {
    expect(canShowJoinButton(sessionAt(30, 60, 'scheduled'), NOW)).toBe(true)
  })

  it('returns true for in-progress sessions', () => {
    expect(canShowJoinButton(sessionAt(-10, 60, 'in_progress'), NOW)).toBe(true)
  })

  it('returns true for sessions long past their end', () => {
    expect(canShowJoinButton(sessionAt(-300, 60, 'scheduled'), NOW)).toBe(true)
  })

  it('returns true even for cancelled sessions', () => {
    expect(canShowJoinButton(sessionAt(30, 60, 'cancelled'), NOW)).toBe(true)
  })

  it('returns true even for completed sessions', () => {
    expect(canShowJoinButton(sessionAt(-30, 60, 'completed'), NOW)).toBe(true)
  })
})
