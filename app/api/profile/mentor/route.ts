import prisma from '@/app/lib/prisma'
import { withApiHandler, requireAuth, successResponse, errorResponse } from '@/app/lib/api-utils'

// GET /api/profile/mentor - Get mentor-specific profile data
export async function GET() {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id

    // Ensure user is a mentor
    if (session.user.role !== 'mentor') {
      return errorResponse('Access denied. Mentor role required.', 403)
    }

    // Fetch mentor profile and user data
    const [user, mentorProfile, cohorts, recentSessions] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          bio: true,
        },
      }),

      prisma.mentorProfile.findUnique({
        where: { userId },
      }),

      // Get all assigned cohorts with learner data
      prisma.cohort.findMany({
        where: { mentorId: userId },
        include: {
          course: {
            select: {
              id: true,
              title: true,
            },
          },
          learners: {
            select: {
              progress: true,
              status: true,
            },
          },
          _count: {
            select: {
              learners: true,
              liveSessions: true,
              assignments: true,
            },
          },
        },
        orderBy: { startDate: 'desc' },
      }),

      // Get sessions in the last 30 days
      prisma.liveSession.findMany({
        where: {
          cohort: { mentorId: userId },
          scheduledAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          },
          status: 'completed',
        },
      }),
    ])

    // Calculate teaching load
    const totalCohorts = cohorts.length
    const activeCohorts = cohorts.filter((c) => c.status === 'active').length
    const totalLearners = cohorts.reduce((sum, c) => sum + c._count.learners, 0)
    const monthlySessionCount = recentSessions.length

    // Calculate performance metrics
    const allLearners = cohorts.flatMap((c) => c.learners)
    const totalLearnersForCalc = allLearners.length

    // Get attendance records for the mentor's sessions
    const attendanceRecords = await prisma.attendanceRecord.findMany({
      where: {
        session: {
          cohort: { mentorId: userId },
          status: 'completed',
        },
      },
    })

    // Calculate average attendance rate
    const totalSessionsWithAttendance = await prisma.liveSession.count({
      where: {
        cohort: { mentorId: userId },
        status: 'completed',
      },
    })
    const avgAttendanceRate = totalSessionsWithAttendance > 0 && totalLearnersForCalc > 0
      ? Math.round((attendanceRecords.length / (totalSessionsWithAttendance * totalLearnersForCalc)) * 100)
      : 0

    // Calculate assignment review completion
    const totalSubmissions = await prisma.submission.count({
      where: {
        assignment: {
          cohort: { mentorId: userId },
        },
      },
    })
    const gradedSubmissions = await prisma.submission.count({
      where: {
        assignment: {
          cohort: { mentorId: userId },
        },
        status: 'graded',
      },
    })
    const assignmentReviewCompletion = totalSubmissions > 0
      ? Math.round((gradedSubmissions / totalSubmissions) * 100)
      : 100

    // Count at-risk learners
    const atRiskLearners = allLearners.filter((l) => l.status === 'at_risk').length

    // Format assigned programs
    const assignedPrograms = cohorts.map((cohort) => ({
      cohortId: cohort.id,
      cohortName: cohort.name,
      courseName: cohort.course.title,
      learnerCount: cohort._count.learners,
      status: cohort.status,
    }))

    // Parse availability JSON
    const availability = mentorProfile?.availabilityJson
      ? (mentorProfile.availabilityJson as Record<string, Array<{ start: string; end: string }>>)
      : null

    return successResponse({
      data: {
        professional: {
          bio: user?.bio || null,
          expertise: mentorProfile?.expertise || [],
          yearsExperience: mentorProfile?.yearsExperience || null,
          linkedinUrl: mentorProfile?.linkedinUrl || null,
          websiteUrl: mentorProfile?.websiteUrl || null,
        },
        teachingLoad: {
          totalCohorts,
          activeCohorts,
          totalLearners,
          monthlySessionCount,
        },
        performance: {
          avgAttendanceRate,
          assignmentReviewCompletion,
          atRiskLearners,
        },
        assignedPrograms,
        availability,
      },
    })
  })
}

// PATCH /api/profile/mentor - Update mentor professional info
export async function PATCH(request: Request) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id

    // Ensure user is a mentor
    if (session.user.role !== 'mentor') {
      return errorResponse('Access denied. Mentor role required.', 403)
    }

    const body = await request.json()
    const { bio, expertise, yearsExperience, linkedinUrl, websiteUrl } = body

    // Update user bio if provided
    if (bio !== undefined) {
      await prisma.user.update({
        where: { id: userId },
        data: { bio },
      })
    }

    // Validate expertise is an array of strings
    if (expertise !== undefined && !Array.isArray(expertise)) {
      return errorResponse('Expertise must be an array of strings', 400)
    }

    // Validate yearsExperience is a positive integer
    if (yearsExperience !== undefined && yearsExperience !== null) {
      if (!Number.isInteger(yearsExperience) || yearsExperience < 0) {
        return errorResponse('Years of experience must be a positive integer', 400)
      }
    }

    // Update or create mentor profile
    const mentorProfile = await prisma.mentorProfile.upsert({
      where: { userId },
      create: {
        userId,
        ...(expertise !== undefined && { expertise }),
        ...(yearsExperience !== undefined && { yearsExperience }),
        ...(linkedinUrl !== undefined && { linkedinUrl }),
        ...(websiteUrl !== undefined && { websiteUrl }),
      },
      update: {
        ...(expertise !== undefined && { expertise }),
        ...(yearsExperience !== undefined && { yearsExperience }),
        ...(linkedinUrl !== undefined && { linkedinUrl }),
        ...(websiteUrl !== undefined && { websiteUrl }),
      },
    })

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { bio: true },
    })

    return successResponse({
      data: {
        bio: user?.bio || null,
        expertise: mentorProfile.expertise,
        yearsExperience: mentorProfile.yearsExperience,
        linkedinUrl: mentorProfile.linkedinUrl,
        websiteUrl: mentorProfile.websiteUrl,
      },
    })
  })
}
