import { NextResponse } from 'next/server'
import { auth } from './auth'
import type { UserRole } from '@prisma/client'

export type ApiError = {
  error: string
  status: number
}

// Standard API response helpers
export function successResponse<T>(data: T, status = 200) {
  return NextResponse.json(data, { status })
}

export function errorResponse(error: string, status = 400) {
  return NextResponse.json({ error }, { status })
}

/**
 * API-key auth for machine-to-machine integration endpoints (e.g. a daily
 * Teams poster). Accepts the key via `x-api-key` or `Authorization: Bearer`.
 * Compares against LMS_API_KEY (comma-separated list allowed for rotation).
 * Returns false when no key is configured so the endpoint fails closed.
 */
export function checkApiKey(request: Request): boolean {
  const configured = process.env.LMS_API_KEY || ''
  if (!configured.trim()) return false
  const validKeys = configured
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean)
  const headerKey = request.headers.get('x-api-key')?.trim() || ''
  const authHeader = request.headers.get('authorization') || ''
  const bearerKey = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : ''
  return validKeys.some((k) => k === headerKey || k === bearerKey)
}

export function unauthorizedResponse(message = 'Unauthorized') {
  return NextResponse.json({ error: message }, { status: 401 })
}

export function forbiddenResponse(message = 'Forbidden') {
  return NextResponse.json({ error: message }, { status: 403 })
}

export function notFoundResponse(resource = 'Resource') {
  return NextResponse.json({ error: `${resource} not found` }, { status: 404 })
}

// Auth helpers
export async function getSession() {
  return await auth()
}

export async function requireAuth() {
  const session = await getSession()
  if (!session) {
    throw { error: 'Unauthorized', status: 401 }
  }
  return session
}

export async function requireRole(allowedRoles: UserRole[]) {
  const session = await requireAuth()
  if (!allowedRoles.includes(session.user.role)) {
    throw { error: 'Forbidden', status: 403 }
  }
  return session
}

export async function requireOrganization() {
  const session = await requireAuth()
  if (session.user.role === 'super_admin') {
    return session
  }
  if (!session.user.organizationId) {
    throw { error: 'User not associated with an organization', status: 403 }
  }
  return session
}

/**
 * Mentors reach the cohorts they teach. Admins reach every cohort of their own
 * organization, and never one of another organization.
 */
export function canAccessCohort(
  user: { id: string; role: string; organizationId?: string | null },
  cohort: { mentorId: string | null; organizationId: string } | null | undefined
): boolean {
  if (!cohort) return false
  if (user.role === 'admin') return cohort.organizationId === user.organizationId
  return cohort.mentorId === user.id
}

// API route wrapper with error handling
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function withApiHandler(
  handler: () => Promise<NextResponse<any>>
): Promise<NextResponse> {
  try {
    return await handler()
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'status' in err && 'error' in err) {
      const apiErr = err as ApiError
      return errorResponse(apiErr.error, apiErr.status)
    }
    // Log detailed error information
    if (err instanceof Error) {
      console.error('API Error:', {
        name: err.name,
        message: err.message,
        stack: err.stack,
      })
    } else {
      console.error('API Error (non-Error object):', err)
    }
    return errorResponse('Internal server error', 500)
  }
}

// Pagination helpers
export function getPaginationParams(searchParams: URLSearchParams) {
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '10', 10)))
  const skip = (page - 1) * limit
  return { page, limit, skip }
}

export function paginatedResponse<T>(
  data: T[],
  total: number,
  page: number,
  limit: number
) {
  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasMore: page * limit < total,
    },
  }
}
