import { describe, it, expect, vi, beforeEach } from 'vitest'
import { auth } from '@/app/lib/auth'
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  forbiddenResponse,
  notFoundResponse,
  getPaginationParams,
  paginatedResponse,
  withApiHandler,
  requireAuth,
  requireRole,
  requireOrganization,
} from '@/app/lib/api-utils'
import { createMockSession } from '../setup'

const mockAuth = vi.mocked(auth)

beforeEach(() => {
  vi.clearAllMocks()
})

// ---------------------------------------------------------------------------
// successResponse
// ---------------------------------------------------------------------------
describe('successResponse', () => {
  it('returns JSON data with 200 status by default', async () => {
    const res = successResponse({ foo: 'bar' })
    const json = await res.json()
    expect(json).toEqual({ foo: 'bar' })
    expect(res.status).toBe(200)
  })

  it('accepts a custom status code', async () => {
    const res = successResponse({ created: true }, 201)
    const json = await res.json()
    expect(json).toEqual({ created: true })
    expect(res.status).toBe(201)
  })

  it('handles an empty object', async () => {
    const res = successResponse({})
    const json = await res.json()
    expect(json).toEqual({})
    expect(res.status).toBe(200)
  })

  it('handles an array payload', async () => {
    const res = successResponse([1, 2, 3])
    const json = await res.json()
    expect(json).toEqual([1, 2, 3])
    expect(res.status).toBe(200)
  })

  it('handles null payload', async () => {
    const res = successResponse(null)
    const json = await res.json()
    expect(json).toBeNull()
    expect(res.status).toBe(200)
  })

  it('handles nested objects', async () => {
    const data = { user: { name: 'Test', roles: ['admin'] } }
    const res = successResponse(data)
    const json = await res.json()
    expect(json).toEqual(data)
  })
})

// ---------------------------------------------------------------------------
// errorResponse
// ---------------------------------------------------------------------------
describe('errorResponse', () => {
  it('returns error message with 400 status by default', async () => {
    const res = errorResponse('Something went wrong')
    const json = await res.json()
    expect(json).toEqual({ error: 'Something went wrong' })
    expect(res.status).toBe(400)
  })

  it('accepts a custom status code', async () => {
    const res = errorResponse('Not found', 404)
    const json = await res.json()
    expect(json).toEqual({ error: 'Not found' })
    expect(res.status).toBe(404)
  })

  it('returns 500 when specified', async () => {
    const res = errorResponse('Internal server error', 500)
    expect(res.status).toBe(500)
    const json = await res.json()
    expect(json.error).toBe('Internal server error')
  })
})

// ---------------------------------------------------------------------------
// unauthorizedResponse
// ---------------------------------------------------------------------------
describe('unauthorizedResponse', () => {
  it('returns 401 with default message', async () => {
    const res = unauthorizedResponse()
    const json = await res.json()
    expect(json).toEqual({ error: 'Unauthorized' })
    expect(res.status).toBe(401)
  })

  it('accepts a custom message', async () => {
    const res = unauthorizedResponse('Token expired')
    const json = await res.json()
    expect(json).toEqual({ error: 'Token expired' })
    expect(res.status).toBe(401)
  })
})

// ---------------------------------------------------------------------------
// forbiddenResponse
// ---------------------------------------------------------------------------
describe('forbiddenResponse', () => {
  it('returns 403 with default message', async () => {
    const res = forbiddenResponse()
    const json = await res.json()
    expect(json).toEqual({ error: 'Forbidden' })
    expect(res.status).toBe(403)
  })

  it('accepts a custom message', async () => {
    const res = forbiddenResponse('Insufficient permissions')
    const json = await res.json()
    expect(json).toEqual({ error: 'Insufficient permissions' })
    expect(res.status).toBe(403)
  })
})

// ---------------------------------------------------------------------------
// notFoundResponse
// ---------------------------------------------------------------------------
describe('notFoundResponse', () => {
  it('returns 404 with default "Resource not found" message', async () => {
    const res = notFoundResponse()
    const json = await res.json()
    expect(json).toEqual({ error: 'Resource not found' })
    expect(res.status).toBe(404)
  })

  it('interpolates the resource name into the message', async () => {
    const res = notFoundResponse('Course')
    const json = await res.json()
    expect(json).toEqual({ error: 'Course not found' })
    expect(res.status).toBe(404)
  })

  it('works with other resource names', async () => {
    const res = notFoundResponse('User')
    const json = await res.json()
    expect(json).toEqual({ error: 'User not found' })
  })
})

// ---------------------------------------------------------------------------
// getPaginationParams
// ---------------------------------------------------------------------------
describe('getPaginationParams', () => {
  it('returns default values when no params provided', () => {
    const params = new URLSearchParams()
    const result = getPaginationParams(params)
    expect(result).toEqual({ page: 1, limit: 10, skip: 0 })
  })

  it('parses page and limit from search params', () => {
    const params = new URLSearchParams({ page: '3', limit: '20' })
    const result = getPaginationParams(params)
    expect(result).toEqual({ page: 3, limit: 20, skip: 40 })
  })

  it('calculates skip correctly', () => {
    const params = new URLSearchParams({ page: '5', limit: '25' })
    const result = getPaginationParams(params)
    expect(result.skip).toBe(100) // (5 - 1) * 25
  })

  it('clamps page to minimum of 1', () => {
    const params = new URLSearchParams({ page: '0' })
    const result = getPaginationParams(params)
    expect(result.page).toBe(1)
    expect(result.skip).toBe(0)
  })

  it('clamps negative page to 1', () => {
    const params = new URLSearchParams({ page: '-5' })
    const result = getPaginationParams(params)
    expect(result.page).toBe(1)
  })

  it('clamps limit to maximum of 100', () => {
    const params = new URLSearchParams({ limit: '500' })
    const result = getPaginationParams(params)
    expect(result.limit).toBe(100)
  })

  it('clamps limit to minimum of 1', () => {
    const params = new URLSearchParams({ limit: '0' })
    const result = getPaginationParams(params)
    expect(result.limit).toBe(1)
  })

  it('clamps negative limit to 1', () => {
    const params = new URLSearchParams({ limit: '-10' })
    const result = getPaginationParams(params)
    expect(result.limit).toBe(1)
  })

  it('handles non-numeric page gracefully (NaN defaults)', () => {
    const params = new URLSearchParams({ page: 'abc' })
    const result = getPaginationParams(params)
    // parseInt('abc') => NaN, Math.max(1, NaN) => NaN, but let's check actual behavior
    // NaN comparison: Math.max(1, NaN) => NaN in JS, so page will be NaN
    // The function uses Math.max(1, parseInt(...)) which returns NaN if parseInt returns NaN
    // This tests the actual behavior
    expect(result.page).toBeNaN()
  })

  it('handles limit at exactly 100', () => {
    const params = new URLSearchParams({ limit: '100' })
    const result = getPaginationParams(params)
    expect(result.limit).toBe(100)
  })

  it('handles limit at exactly 1', () => {
    const params = new URLSearchParams({ limit: '1' })
    const result = getPaginationParams(params)
    expect(result.limit).toBe(1)
  })

  it('computes skip for page 1 as 0', () => {
    const params = new URLSearchParams({ page: '1', limit: '10' })
    const result = getPaginationParams(params)
    expect(result.skip).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// paginatedResponse
// ---------------------------------------------------------------------------
describe('paginatedResponse', () => {
  it('returns data with correct pagination metadata', () => {
    const data = [{ id: 1 }, { id: 2 }]
    const result = paginatedResponse(data, 50, 1, 10)
    expect(result).toEqual({
      data,
      pagination: {
        page: 1,
        limit: 10,
        total: 50,
        totalPages: 5,
        hasMore: true,
      },
    })
  })

  it('sets hasMore to false on the last page', () => {
    const data = [{ id: 5 }]
    const result = paginatedResponse(data, 5, 1, 10)
    expect(result.pagination.hasMore).toBe(false)
  })

  it('sets hasMore to false when page * limit equals total', () => {
    const data = [{ id: 10 }]
    const result = paginatedResponse(data, 20, 2, 10)
    // page * limit = 20, total = 20 => 20 < 20 => false
    expect(result.pagination.hasMore).toBe(false)
  })

  it('sets hasMore to true when there are more pages', () => {
    const data = [{ id: 1 }]
    const result = paginatedResponse(data, 20, 1, 10)
    // page * limit = 10, total = 20 => 10 < 20 => true
    expect(result.pagination.hasMore).toBe(true)
  })

  it('calculates totalPages correctly with Math.ceil', () => {
    const result = paginatedResponse([], 7, 1, 3)
    expect(result.pagination.totalPages).toBe(3) // Math.ceil(7/3) = 3
  })

  it('returns totalPages of 1 when total <= limit', () => {
    const result = paginatedResponse([{ id: 1 }], 5, 1, 10)
    expect(result.pagination.totalPages).toBe(1)
  })

  it('returns totalPages of 0 when total is 0', () => {
    const result = paginatedResponse([], 0, 1, 10)
    expect(result.pagination.totalPages).toBe(0)
    expect(result.pagination.hasMore).toBe(false)
  })

  it('handles empty data array', () => {
    const result = paginatedResponse([], 0, 1, 10)
    expect(result.data).toEqual([])
    expect(result.pagination.total).toBe(0)
  })

  it('preserves all items in data array', () => {
    const data = [{ a: 1 }, { a: 2 }, { a: 3 }]
    const result = paginatedResponse(data, 100, 2, 3)
    expect(result.data).toHaveLength(3)
    expect(result.data).toEqual(data)
  })
})

// ---------------------------------------------------------------------------
// withApiHandler
// ---------------------------------------------------------------------------
describe('withApiHandler', () => {
  it('returns the response from a successful handler', async () => {
    const res = await withApiHandler(async () => {
      return successResponse({ ok: true })
    })
    const json = await res.json()
    expect(json).toEqual({ ok: true })
    expect(res.status).toBe(200)
  })

  it('catches ApiError objects and returns the appropriate error response', async () => {
    const res = await withApiHandler(async () => {
      throw { error: 'Not found', status: 404 }
    })
    const json = await res.json()
    expect(json).toEqual({ error: 'Not found' })
    expect(res.status).toBe(404)
  })

  it('catches ApiError with 401 status', async () => {
    const res = await withApiHandler(async () => {
      throw { error: 'Unauthorized', status: 401 }
    })
    const json = await res.json()
    expect(json).toEqual({ error: 'Unauthorized' })
    expect(res.status).toBe(401)
  })

  it('catches ApiError with 403 status', async () => {
    const res = await withApiHandler(async () => {
      throw { error: 'Forbidden', status: 403 }
    })
    const json = await res.json()
    expect(json).toEqual({ error: 'Forbidden' })
    expect(res.status).toBe(403)
  })

  it('returns 500 for Error instances', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await withApiHandler(async () => {
      throw new Error('Database connection failed')
    })
    const json = await res.json()
    expect(json).toEqual({ error: 'Internal server error' })
    expect(res.status).toBe(500)
    expect(consoleSpy).toHaveBeenCalled()
    consoleSpy.mockRestore()
  })

  it('logs Error details (name, message, stack)', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const testError = new Error('test error')
    await withApiHandler(async () => {
      throw testError
    })
    expect(consoleSpy).toHaveBeenCalledWith('API Error:', {
      name: testError.name,
      message: testError.message,
      stack: testError.stack,
    })
    consoleSpy.mockRestore()
  })

  it('returns 500 for unknown non-Error thrown values', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await withApiHandler(async () => {
      throw 'some string error'
    })
    const json = await res.json()
    expect(json).toEqual({ error: 'Internal server error' })
    expect(res.status).toBe(500)
    consoleSpy.mockRestore()
  })

  it('logs non-Error objects with appropriate label', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    await withApiHandler(async () => {
      throw 'string error'
    })
    expect(consoleSpy).toHaveBeenCalledWith('API Error (non-Error object):', 'string error')
    consoleSpy.mockRestore()
  })

  it('returns 500 for thrown null', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await withApiHandler(async () => {
      throw null
    })
    const json = await res.json()
    expect(json).toEqual({ error: 'Internal server error' })
    expect(res.status).toBe(500)
    consoleSpy.mockRestore()
  })

  it('returns 500 for thrown number', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await withApiHandler(async () => {
      throw 42
    })
    expect(res.status).toBe(500)
    consoleSpy.mockRestore()
  })

  it('treats objects without both error and status fields as unknown errors', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await withApiHandler(async () => {
      throw { message: 'no error field' }
    })
    expect(res.status).toBe(500)
    consoleSpy.mockRestore()
  })
})

// ---------------------------------------------------------------------------
// requireAuth
// ---------------------------------------------------------------------------
describe('requireAuth', () => {
  it('returns the session when authenticated', async () => {
    const mockSession = createMockSession('admin')
    mockAuth.mockResolvedValue(mockSession as any)

    const session = await requireAuth()
    expect(session).toEqual(mockSession)
  })

  it('throws 401 when session is null', async () => {
    mockAuth.mockResolvedValue(null as any)

    try {
      await requireAuth()
      // Should not reach here
      expect.unreachable('Expected requireAuth to throw')
    } catch (err: any) {
      expect(err).toEqual({ error: 'Unauthorized', status: 401 })
    }
  })

  it('throws 401 when session is undefined', async () => {
    mockAuth.mockResolvedValue(undefined as any)

    try {
      await requireAuth()
      expect.unreachable('Expected requireAuth to throw')
    } catch (err: any) {
      expect(err).toEqual({ error: 'Unauthorized', status: 401 })
    }
  })

  it('works correctly with withApiHandler to produce 401 response', async () => {
    mockAuth.mockResolvedValue(null as any)

    const res = await withApiHandler(async () => {
      await requireAuth()
      return successResponse({ unreachable: true })
    })

    const json = await res.json()
    expect(json).toEqual({ error: 'Unauthorized' })
    expect(res.status).toBe(401)
  })
})

// ---------------------------------------------------------------------------
// requireRole
// ---------------------------------------------------------------------------
describe('requireRole', () => {
  it('returns the session when the user role is in the allowed list', async () => {
    const mockSession = createMockSession('admin')
    mockAuth.mockResolvedValue(mockSession as any)

    const session = await requireRole(['admin', 'mentor'])
    expect(session).toEqual(mockSession)
  })

  it('throws 403 when the user role is not allowed', async () => {
    const mockSession = createMockSession('learner')
    mockAuth.mockResolvedValue(mockSession as any)

    try {
      await requireRole(['admin', 'mentor'])
      expect.unreachable('Expected requireRole to throw')
    } catch (err: any) {
      expect(err).toEqual({ error: 'Forbidden', status: 403 })
    }
  })

  it('throws 401 when not authenticated (no session)', async () => {
    mockAuth.mockResolvedValue(null as any)

    try {
      await requireRole(['admin'])
      expect.unreachable('Expected requireRole to throw')
    } catch (err: any) {
      expect(err).toEqual({ error: 'Unauthorized', status: 401 })
    }
  })

  it('accepts super_admin when included in allowed roles', async () => {
    const mockSession = createMockSession('super_admin')
    mockAuth.mockResolvedValue(mockSession as any)

    const session = await requireRole(['super_admin', 'admin'])
    expect(session).toEqual(mockSession)
  })

  it('rejects super_admin when not in allowed roles', async () => {
    const mockSession = createMockSession('super_admin')
    mockAuth.mockResolvedValue(mockSession as any)

    try {
      await requireRole(['admin', 'mentor'])
      expect.unreachable('Expected requireRole to throw')
    } catch (err: any) {
      expect(err).toEqual({ error: 'Forbidden', status: 403 })
    }
  })

  it('works with a single role in the array', async () => {
    const mockSession = createMockSession('mentor')
    mockAuth.mockResolvedValue(mockSession as any)

    const session = await requireRole(['mentor'])
    expect(session).toEqual(mockSession)
  })

  it('rejects when role list is empty', async () => {
    const mockSession = createMockSession('admin')
    mockAuth.mockResolvedValue(mockSession as any)

    try {
      await requireRole([])
      expect.unreachable('Expected requireRole to throw')
    } catch (err: any) {
      expect(err).toEqual({ error: 'Forbidden', status: 403 })
    }
  })

  it('works correctly with withApiHandler to produce 403 response', async () => {
    const mockSession = createMockSession('learner')
    mockAuth.mockResolvedValue(mockSession as any)

    const res = await withApiHandler(async () => {
      await requireRole(['admin'])
      return successResponse({ unreachable: true })
    })

    const json = await res.json()
    expect(json).toEqual({ error: 'Forbidden' })
    expect(res.status).toBe(403)
  })
})

// ---------------------------------------------------------------------------
// requireOrganization
// ---------------------------------------------------------------------------
describe('requireOrganization', () => {
  it('returns the session for a user with an organizationId', async () => {
    const mockSession = createMockSession('admin')
    mockAuth.mockResolvedValue(mockSession as any)

    const session = await requireOrganization()
    expect(session).toEqual(mockSession)
    expect(session.user.organizationId).toBe('org-123')
  })

  it('returns the session for super_admin even without organizationId', async () => {
    const mockSession = createMockSession('super_admin')
    mockAuth.mockResolvedValue(mockSession as any)

    const session = await requireOrganization()
    expect(session).toEqual(mockSession)
    expect(session.user.organizationId).toBeNull()
  })

  it('throws 403 when non-super_admin user has no organizationId', async () => {
    const mockSession = createMockSession('admin', { organizationId: null })
    mockAuth.mockResolvedValue(mockSession as any)

    try {
      await requireOrganization()
      expect.unreachable('Expected requireOrganization to throw')
    } catch (err: any) {
      expect(err).toEqual({
        error: 'User not associated with an organization',
        status: 403,
      })
    }
  })

  it('throws 403 for mentor without organizationId', async () => {
    const mockSession = createMockSession('mentor', { organizationId: null })
    mockAuth.mockResolvedValue(mockSession as any)

    try {
      await requireOrganization()
      expect.unreachable('Expected requireOrganization to throw')
    } catch (err: any) {
      expect(err.status).toBe(403)
      expect(err.error).toBe('User not associated with an organization')
    }
  })

  it('throws 403 for learner without organizationId', async () => {
    const mockSession = createMockSession('learner', { organizationId: null })
    mockAuth.mockResolvedValue(mockSession as any)

    try {
      await requireOrganization()
      expect.unreachable('Expected requireOrganization to throw')
    } catch (err: any) {
      expect(err.status).toBe(403)
    }
  })

  it('throws 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null as any)

    try {
      await requireOrganization()
      expect.unreachable('Expected requireOrganization to throw')
    } catch (err: any) {
      expect(err).toEqual({ error: 'Unauthorized', status: 401 })
    }
  })

  it('returns session for learner with valid organizationId', async () => {
    const mockSession = createMockSession('learner')
    mockAuth.mockResolvedValue(mockSession as any)

    const session = await requireOrganization()
    expect(session.user.organizationId).toBe('org-123')
  })

  it('returns session for mentor with valid organizationId', async () => {
    const mockSession = createMockSession('mentor')
    mockAuth.mockResolvedValue(mockSession as any)

    const session = await requireOrganization()
    expect(session.user.organizationId).toBe('org-123')
  })

  it('works correctly with withApiHandler when org is missing', async () => {
    const mockSession = createMockSession('admin', { organizationId: null })
    mockAuth.mockResolvedValue(mockSession as any)

    const res = await withApiHandler(async () => {
      await requireOrganization()
      return successResponse({ unreachable: true })
    })

    const json = await res.json()
    expect(json).toEqual({ error: 'User not associated with an organization' })
    expect(res.status).toBe(403)
  })
})

// ---------------------------------------------------------------------------
// Integration: withApiHandler + auth helpers
// ---------------------------------------------------------------------------
describe('withApiHandler integration with auth helpers', () => {
  it('handles full happy path: auth -> role check -> org check -> response', async () => {
    const mockSession = createMockSession('admin')
    mockAuth.mockResolvedValue(mockSession as any)

    const res = await withApiHandler(async () => {
      const session = await requireRole(['admin'])
      await requireOrganization()
      return successResponse({ userId: session.user.id })
    })

    const json = await res.json()
    expect(json).toEqual({ userId: 'user-123' })
    expect(res.status).toBe(200)
  })

  it('short-circuits at auth check when unauthenticated', async () => {
    mockAuth.mockResolvedValue(null as any)

    const res = await withApiHandler(async () => {
      await requireRole(['admin'])
      // Should never reach here
      return successResponse({ unreachable: true })
    })

    expect(res.status).toBe(401)
  })

  it('short-circuits at role check when unauthorized', async () => {
    const mockSession = createMockSession('learner')
    mockAuth.mockResolvedValue(mockSession as any)

    const res = await withApiHandler(async () => {
      await requireRole(['admin', 'mentor'])
      // Should never reach here
      return successResponse({ unreachable: true })
    })

    expect(res.status).toBe(403)
  })
})
