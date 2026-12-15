import { NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import prisma from '@/app/lib/prisma'
import bcrypt from 'bcryptjs'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
  getPaginationParams,
  paginatedResponse,
} from '@/app/lib/api-utils'
import { createNotification } from '@/app/lib/notifications'
import { logAudit } from '@/app/lib/audit'
import { sendWelcomeEmail } from '@/app/lib/email'

export async function GET(request: Request) {
  return withApiHandler(async () => {
    console.log('Mentors API - Starting...')

    // Step 1: Auth check (allow both admin and super_admin)
    const session = await requireRole(['admin', 'super_admin'])
    console.log('Mentors API - Auth passed, role:', session.user.role)

    await requireOrganization()
    console.log('Mentors API - Org check passed, orgId:', session.user.organizationId)

    // Handle super_admin case - they need to specify an org or we can't query
    if (!session.user.organizationId) {
      console.log('Mentors API - No organizationId, returning empty list')
      return successResponse(paginatedResponse([], 0, 1, 10))
    }

    const organizationId = session.user.organizationId
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)
    const search = searchParams.get('search')

    console.log('Mentors API - Querying with orgId:', organizationId, 'search:', search)

    // Simplified query without complex nesting
    const mentors = await prisma.user.findMany({
      where: {
        organizationId,
        role: 'mentor',
        status: 'active',
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
      skip,
      take: limit,
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        createdAt: true,
        lastLogin: true,
        mentorCohorts: {
          select: {
            id: true,
            name: true,
            status: true,
            learnerCount: true,
            course: { select: { title: true } },
          },
        },
        _count: {
          select: { mentorCohorts: true },
        },
      },
    })

    console.log('Mentors API - Found', mentors.length, 'mentors')

    const total = await prisma.user.count({
      where: {
        organizationId,
        role: 'mentor',
        status: 'active',
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
    })

    console.log('Mentors API - Total count:', total)

    // Get mentor profiles if we have mentors
    const profileMap = new Map<string, {
      expertise: string[]
      compensation: number | null
      compensationType: string | null
      classesTaken: number
      totalHoursTaught: number
      efficiencyScore: number | null
      dateOfJoining: Date | null
      documentCount: number
      paymentCount: number
    }>()

    if (mentors.length > 0) {
      const mentorIds = mentors.map((m) => m.id)
      const mentorProfiles = await prisma.mentorProfile.findMany({
        where: { userId: { in: mentorIds } },
        include: {
          _count: {
            select: { documents: true, payments: true },
          },
        },
      })

      console.log('Mentors API - Found', mentorProfiles.length, 'mentor profiles')

      mentorProfiles.forEach((p) => {
        profileMap.set(p.userId, {
          expertise: p.expertise,
          compensation: p.compensation,
          compensationType: p.compensationType,
          classesTaken: p.classesTaken,
          totalHoursTaught: p.totalHoursTaught,
          efficiencyScore: p.efficiencyScore,
          dateOfJoining: p.dateOfJoining,
          documentCount: p._count.documents,
          paymentCount: p._count.payments,
        })
      })
    }

    // Build response
    const mentorsWithStats = mentors.map((m) => {
      const activeCohorts = m.mentorCohorts.filter((c) => c.status === 'active')
      const totalLearners = m.mentorCohorts.reduce(
        (sum, c) => sum + c.learnerCount,
        0
      )
      const profile = profileMap.get(m.id)

      return {
        id: m.id,
        name: m.name,
        email: m.email,
        avatarUrl: m.avatarUrl,
        createdAt: m.createdAt,
        lastLogin: m.lastLogin,
        totalCohorts: m._count.mentorCohorts,
        activeCohorts: activeCohorts.length,
        totalLearners,
        cohorts: m.mentorCohorts,
        profile: profile || null,
      }
    })

    console.log('Mentors API - Returning', mentorsWithStats.length, 'mentors with stats')
    return successResponse(paginatedResponse(mentorsWithStats, total, page, limit))
  })
}

// Generate a random password
function generatePassword(length = 12) {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'
  let password = ''
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return password
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const body = await request.json()
    const { name, email, phone } = body

    if (!name || !email) {
      return errorResponse('Name and email are required', 400)
    }

    // Validate phone if provided
    if (phone && !/^\+91[0-9]{10}$/.test(phone)) {
      return errorResponse('Invalid phone number. Must be in format +91XXXXXXXXXX', 400)
    }

    // Check for duplicate email
    const existingEmail = await prisma.user.findUnique({
      where: { email },
    })
    if (existingEmail) {
      return errorResponse('A user with this email already exists', 400)
    }

    // Check for duplicate phone if provided
    if (phone) {
      const existingPhone = await prisma.user.findFirst({
        where: { phone },
      })
      if (existingPhone) {
        return errorResponse('A user with this phone number already exists', 400)
      }
    }

    // Get organization info
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { name: true, slug: true },
    })

    if (!organization) {
      return errorResponse('Organization not found', 404)
    }

    // Generate password and hash it
    const plainPassword = generatePassword()
    const hashedPassword = await bcrypt.hash(plainPassword, 10)

    // Create the mentor user
    let mentor
    try {
      mentor = await prisma.user.create({
        data: {
          email,
          name,
          password: hashedPassword,
          role: 'mentor',
          status: 'active',
          organizationId,
          avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
          ...(phone ? { phone } : {}),
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          avatarUrl: true,
          createdAt: true,
        },
      })
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        const target = (err.meta?.target as string[]) ?? []
        const field = target.includes('phone') ? 'phone number' : 'email'
        return errorResponse(`A user with this ${field} already exists`, 400)
      }
      throw err
    }

    // Create welcome notification
    await createNotification({
      userId: mentor.id,
      type: 'system',
      title: 'Welcome to Cohort LMS!',
      message: `Welcome ${name}! You have been added as a mentor. Check your email for login credentials.`,
    })

    // Log the action
    await logAudit({
      userId: session.user.id,
      organizationId,
      action: 'USER_CREATED',
      entityType: 'user',
      entityId: mentor.id,
      description: `Created mentor: ${mentor.name} (${mentor.email})`,
      metadata: { role: 'mentor' },
    })

    // Send welcome email with credentials
    const loginUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/login`

    try {
      await sendWelcomeEmail({
        name: mentor.name,
        email: mentor.email,
        password: plainPassword,
        role: 'mentor',
        organizationName: organization.name,
        loginUrl,
      })
    } catch (emailError) {
      console.error('Failed to send welcome email:', emailError)
      // Don't fail the request if email fails - mentor is already created
    }

    return successResponse({
      mentor,
      message: 'Mentor created successfully. Login credentials have been sent via email.',
    }, 201)
  })
}
