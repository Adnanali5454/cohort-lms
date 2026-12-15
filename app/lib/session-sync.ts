/**
 * Best-effort sync of LiveSession.status against real elapsed time.
 *
 * Postgres-side SQL: any row whose `scheduledAt + duration + 1h grace` is in
 * the past AND whose status is still `scheduled` or `in_progress` gets flipped
 * to `completed`. The 1h grace matches `JOIN_BUTTON_GRACE_MS` in
 * `session-status.ts` so a session is not auto-completed while the Join
 * button is still meant to be visible (BT-273). `cancelled` rows are never
 * touched.
 *
 * Returns the number of rows updated. Errors are swallowed and logged so this
 * function is safe to call from request handlers; callers must never block on
 * a successful response from this.
 */

import type { PrismaClient } from '@prisma/client'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Prisma = PrismaClient | any

let lastRunAt = 0
const MIN_INTERVAL_MS = 60 * 1000 // throttle: at most once per minute per process

export async function autoCompletePastSessions(
  prisma: Prisma,
  options: { force?: boolean } = {}
): Promise<number> {
  const now = Date.now()
  if (!options.force && now - lastRunAt < MIN_INTERVAL_MS) {
    return 0
  }
  lastRunAt = now

  try {
    const result = await prisma.$executeRaw`
      UPDATE "LiveSession"
      SET "status" = 'completed', "updatedAt" = NOW()
      WHERE "status" IN ('scheduled', 'in_progress')
        AND "scheduledAt" + ("duration" * INTERVAL '1 minute') + INTERVAL '1 hour' <= NOW()
    `
    return typeof result === 'number' ? result : 0
  } catch (err) {
    console.error('autoCompletePastSessions failed:', err)
    return 0
  }
}
