import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import { sessionInCohorts } from '@/app/lib/attendance'
import {
  withApiHandler,
  requireRole,
  successResponse,
  notFoundResponse,
  forbiddenResponse,
} from '@/app/lib/api-utils'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const { id: learnerId } = await params
    const { searchParams } = new URL(request.url)
    const cohortId = searchParams.get('cohortId')

    // Get mentor's cohorts
    const mentorCohorts = await prisma.cohort.findMany({
      where: { mentorId: session.user.id },
      select: { id: true },
    })
    const cohortIds = mentorCohorts.map((c) => c.id)

    // Get learner's enrollments in mentor's cohorts
    const enrollments = await prisma.cohortLearner.findMany({
      where: {
        learnerId,
        cohortId: cohortId ? cohortId : { in: cohortIds },
      },
      include: {
        cohort: {
          include: {
            course: {
              select: { id: true, title: true },
            },
          },
        },
        learner: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
      },
    })

    if (enrollments.length === 0) {
      return notFoundResponse('Learner enrollment in your cohorts')
    }

    // Verify mentor has access (at least one enrollment in mentor's cohorts)
    const hasAccess =
      session.user.role === 'admin' ||
      enrollments.some((e) => cohortIds.includes(e.cohortId))
    if (!hasAccess) {
      return forbiddenResponse('You do not have access to this learner')
    }

    // Get detailed progress for each enrollment
    const progressData = await Promise.all(
      enrollments.map(async (enrollment) => {
        // Get submissions for this cohort
        const submissions = await prisma.submission.findMany({
          where: {
            learnerId,
            assignment: {
              cohortId: enrollment.cohortId,
            },
          },
          include: {
            assignment: {
              select: {
                id: true,
                title: true,
                maxScore: true,
                dueDate: true,
              },
            },
          },
          orderBy: { submittedAt: 'desc' },
        })

        // Get attendance for this cohort — held sessions, matched via legacy
        // cohortId OR the SessionCohort junction (multi-cohort sessions).
        const sessions = await prisma.liveSession.findMany({
          where: {
            status: 'completed',
            ...sessionInCohorts([enrollment.cohortId]),
          },
          include: {
            attendance: {
              where: { learnerId },
            },
          },
          orderBy: { scheduledAt: 'desc' },
        })

        const attendedSessions = sessions.filter((s) => s.attendance.length > 0)
        const attendanceRate =
          sessions.length > 0 ? (attendedSessions.length / sessions.length) * 100 : 0

        // Get content progress
        const courseModules = await prisma.module.findMany({
          where: { courseId: enrollment.cohort.courseId },
          include: {
            contents: {
              include: {
                contentProgress: {
                  where: { learnerId },
                },
              },
            },
          },
          orderBy: { order: 'asc' },
        })

        const totalContents = courseModules.reduce(
          (sum, m) => sum + m.contents.length,
          0
        )
        const completedContents = courseModules.reduce(
          (sum, m) =>
            sum +
            m.contents.filter((c) =>
              c.contentProgress.some((p) => p.isCompleted)
            ).length,
          0
        )

        // Get mentor notes
        const mentorNotes = await prisma.mentorNote.findMany({
          where: {
            learnerId,
            cohortId: enrollment.cohortId,
            mentorId: session.user.id,
          },
          orderBy: { createdAt: 'desc' },
        })

        return {
          cohort: {
            id: enrollment.cohort.id,
            name: enrollment.cohort.name,
            course: enrollment.cohort.course,
            status: enrollment.cohort.status,
          },
          enrollment: {
            progress: enrollment.progress,
            score: enrollment.score,
            status: enrollment.status,
            enrolledAt: enrollment.enrolledAt,
            completedAt: enrollment.completedAt,
          },
          submissions: submissions.map((s) => ({
            id: s.id,
            assignment: s.assignment,
            submittedAt: s.submittedAt,
            status: s.status,
            score: s.score,
            feedback: s.feedback,
          })),
          attendance: {
            totalSessions: sessions.length,
            attendedSessions: attendedSessions.length,
            attendanceRate,
            sessions: sessions.map((s) => ({
              id: s.id,
              title: s.title,
              scheduledAt: s.scheduledAt,
              attended: s.attendance.length > 0,
              duration: s.attendance[0]?.duration || null,
            })),
          },
          contentProgress: {
            totalContents,
            completedContents,
            completionRate:
              totalContents > 0 ? (completedContents / totalContents) * 100 : 0,
            modules: courseModules.map((m) => ({
              id: m.id,
              title: m.title,
              totalContents: m.contents.length,
              completedContents: m.contents.filter((c) =>
                c.contentProgress.some((p) => p.isCompleted)
              ).length,
            })),
          },
          notes: mentorNotes,
        }
      })
    )

    return successResponse({
      learner: enrollments[0].learner,
      progress: progressData,
    })
  })
}
