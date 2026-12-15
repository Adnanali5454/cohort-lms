import prisma from '@/app/lib/prisma'
import { withApiHandler, requireAuth, successResponse, errorResponse } from '@/app/lib/api-utils'

// GET /api/profile/learner - Get learner-specific profile data
export async function GET() {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id

    // Ensure user is a learner
    if (session.user.role !== 'learner') {
      return errorResponse('Access denied. Learner role required.', 403)
    }

    // Fetch all learner data in parallel
    const [enrollments, certificates, upcomingSessions, submissions, contentProgress] = await Promise.all([
      // Get enrolled programs with cohort, course, and mentor info
      prisma.cohortLearner.findMany({
        where: { learnerId: userId },
        include: {
          cohort: {
            include: {
              course: {
                select: {
                  id: true,
                  title: true,
                  moduleCount: true,
                },
              },
              mentor: {
                select: {
                  id: true,
                  name: true,
                  avatarUrl: true,
                },
              },
            },
          },
        },
        orderBy: { enrolledAt: 'desc' },
      }),

      // Get issued certificates
      prisma.certificate.findMany({
        where: {
          learnerId: userId,
          status: 'issued',
        },
        include: {
          learner: {
            include: {
              enrollments: {
                include: {
                  cohort: {
                    include: {
                      course: {
                        select: { title: true },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { issuedAt: 'desc' },
      }),

      // Get upcoming live sessions
      prisma.liveSession.findMany({
        where: {
          cohort: {
            learners: {
              some: { learnerId: userId },
            },
          },
          scheduledAt: { gte: new Date() },
          status: { in: ['scheduled', 'in_progress'] },
        },
        include: {
          cohort: {
            include: {
              mentor: {
                select: { name: true },
              },
            },
          },
        },
        orderBy: { scheduledAt: 'asc' },
        take: 5,
      }),

      // Get pending submissions
      prisma.submission.findMany({
        where: {
          learnerId: userId,
          status: 'pending_review',
        },
      }),

      // Get content progress for module completion calculation
      prisma.contentProgress.findMany({
        where: {
          learnerId: userId,
          isCompleted: true,
        },
        include: {
          content: {
            include: {
              module: {
                include: {
                  course: true,
                },
              },
            },
          },
        },
      }),
    ])

    // Calculate enrolled programs data
    const enrolledPrograms = enrollments.map((enrollment) => ({
      cohortId: enrollment.cohort.id,
      cohortName: enrollment.cohort.name,
      courseName: enrollment.cohort.course.title,
      mentorName: enrollment.cohort.mentor?.name || null,
      mentorAvatarUrl: enrollment.cohort.mentor?.avatarUrl || null,
      progress: enrollment.progress,
      startDate: enrollment.cohort.startDate.toISOString(),
      endDate: enrollment.cohort.endDate.toISOString(),
      status: enrollment.cohort.status,
    }))

    // Calculate progress snapshot
    const totalModules = enrollments.reduce(
      (sum, e) => sum + (e.cohort.course.moduleCount || 0),
      0
    )

    // Count completed modules by checking content progress
    const completedModuleIds = new Set(
      contentProgress
        .filter((cp) => cp.isCompleted)
        .map((cp) => cp.content.module.id)
    )
    const completedModules = completedModuleIds.size

    const overallProgress = enrollments.length > 0
      ? Math.round(
        enrollments.reduce((sum, e) => sum + e.progress, 0) / enrollments.length
      )
      : 0

    const progressSnapshot = {
      overallProgress,
      completedModules,
      totalModules,
      pendingAssignments: submissions.length,
    }

    // Get course name for certificates
    const certificatesData = await Promise.all(
      certificates.map(async (cert) => {
        // Get cohort info to find course name
        const cohort = await prisma.cohort.findUnique({
          where: { id: cert.cohortId },
          include: {
            course: {
              select: { title: true },
            },
          },
        })

        return {
          id: cert.id,
          courseName: cohort?.course.title || 'Unknown Course',
          issuedAt: cert.issuedAt?.toISOString() || cert.createdAt.toISOString(),
          downloadUrl: cert.downloadUrl,
        }
      })
    )

    // Format upcoming meetings
    const upcomingMeetings = upcomingSessions.map((session) => ({
      sessionId: session.id,
      title: session.title,
      scheduledAt: session.scheduledAt.toISOString(),
      mentorName: session.cohort?.mentor?.name || null,
    }))

    // Get unique assigned mentors
    const mentorMap = new Map<string, { id: string; name: string; avatarUrl: string | null }>()
    enrollments.forEach((enrollment) => {
      if (enrollment.cohort.mentor) {
        const mentor = enrollment.cohort.mentor
        if (!mentorMap.has(mentor.id)) {
          mentorMap.set(mentor.id, {
            id: mentor.id,
            name: mentor.name,
            avatarUrl: mentor.avatarUrl,
          })
        }
      }
    })
    const assignedMentors = Array.from(mentorMap.values())

    return successResponse({
      data: {
        enrolledPrograms,
        progressSnapshot,
        certificates: certificatesData,
        upcomingMeetings,
        assignedMentors,
      },
    })
  })
}
