/**
 * Review-session slot helpers.
 *
 * Mentors save availability as wide *windows* per weekday (e.g. 09:00-14:30).
 * Learners book *slots* of a fixed length (30 minutes for v1) inside those
 * windows. This module is the single place where windows are expanded into
 * bookable slots and where already-booked slots are subtracted from the pool.
 *
 * Used by:
 *   - app/components/modals/RequestReviewSessionModal.tsx   (learner)
 *   - app/components/modals/PostponeReviewSessionModal.tsx  (mentor)
 *
 * Pure functions — no side effects, no DB calls — so they're trivially
 * testable and safe to import client-side.
 */

/** A mentor's availability window — "HH:MM" 24h strings. */
export interface AvailabilityWindow {
  start: string
  end: string
}

/** A bookable slot generated from a window. Same shape as the window. */
export interface Slot {
  start: string
  end: string
}

/** A booked time range — used to subtract slots a learner has already taken. */
export interface BookedRange {
  /** ISO 8601 or any string that `new Date(...)` accepts. */
  scheduledAt: string | Date
  /** Minutes. */
  duration: number
}

export const DEFAULT_SLOT_DURATION_MIN = 30

// ── HH:MM helpers ──────────────────────────────────────────────────────────

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

function toHHMM(minutesFromMidnight: number): string {
  const h = Math.floor(minutesFromMidnight / 60)
  const m = minutesFromMidnight % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

// ── Public API ─────────────────────────────────────────────────────────────

/**
 * Expand one or more availability windows into a flat list of slots of
 * `slotDurationMin` length. Partial trailing time inside a window (less
 * than one slot) is dropped — e.g. 09:00-14:35 with 30-min slots stops at
 * 14:30, not at 14:35.
 *
 * Slots are sorted ascending by start time and deduplicated across windows.
 */
export function expandWindowsToSlots(
  windows: AvailabilityWindow[],
  slotDurationMin: number = DEFAULT_SLOT_DURATION_MIN
): Slot[] {
  if (!Array.isArray(windows) || windows.length === 0) return []
  if (slotDurationMin <= 0) return []

  const seen = new Set<string>()
  const out: Slot[] = []

  for (const w of windows) {
    if (!w?.start || !w?.end) continue
    const startMin = toMinutes(w.start)
    const endMin = toMinutes(w.end)
    if (Number.isNaN(startMin) || Number.isNaN(endMin) || endMin <= startMin) continue

    for (let cursor = startMin; cursor + slotDurationMin <= endMin; cursor += slotDurationMin) {
      const slot: Slot = {
        start: toHHMM(cursor),
        end: toHHMM(cursor + slotDurationMin),
      }
      const key = `${slot.start}-${slot.end}`
      if (!seen.has(key)) {
        seen.add(key)
        out.push(slot)
      }
    }
  }

  // Sort by start (deterministic for tests + UI)
  out.sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
  return out
}

/**
 * Remove any slot from `slots` that overlaps with any of the booked time
 * ranges that fall on `forDate`. Overlap is strict — touching boundaries
 * (e.g. one ends at 10:00 and the next starts at 10:00) do NOT count as
 * overlap, so back-to-back slots are fine.
 *
 * `forDate` is treated as a local-day boundary: bookings whose start time
 * has a different YYYY-MM-DD (local) are ignored.
 */
export function subtractBookedSlots(
  slots: Slot[],
  bookedRanges: BookedRange[],
  forDate: Date,
  /**
   * Optional ID of a session to ignore in the subtraction (used by the
   * postpone modal so the mentor doesn't see the session they're moving
   * as "blocking" itself).
   */
  ignoreId?: string,
  bookedIdAccessor?: (range: BookedRange) => string | undefined
): Slot[] {
  if (!bookedRanges || bookedRanges.length === 0) return slots

  const dayKey = ymdLocal(forDate)

  // Convert booked ranges to [startMin, endMin] pairs in local minutes,
  // but only for entries that land on the requested local day.
  const blocked: Array<[number, number]> = []
  for (const r of bookedRanges) {
    if (ignoreId && bookedIdAccessor && bookedIdAccessor(r) === ignoreId) continue
    const start = new Date(r.scheduledAt)
    if (Number.isNaN(start.getTime())) continue
    if (ymdLocal(start) !== dayKey) continue
    const startMin = start.getHours() * 60 + start.getMinutes()
    const endMin = startMin + (r.duration || 0)
    if (endMin > startMin) blocked.push([startMin, endMin])
  }

  if (blocked.length === 0) return slots

  return slots.filter((s) => {
    const sStart = toMinutes(s.start)
    const sEnd = toMinutes(s.end)
    // Strict overlap: starts before the booking ends AND ends after the
    // booking starts. Equal boundaries don't count.
    return !blocked.some(([bStart, bEnd]) => sStart < bEnd && sEnd > bStart)
  })
}

function ymdLocal(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
