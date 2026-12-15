import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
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
    const { id } = await params

    const cohort = await prisma.cohort.findUnique({
      where: { id },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            description: true,
            thumbnailUrl: true,
            modules: {
              orderBy: { order: 'asc' },
              select: {
                id: true,
                title: true,
                order: true,
              },
            },
          },
        },
        learners: {
          include: {
            learner: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
              },
            },
          },
          orderBy: { enrolledAt: 'desc' },
        },
        assignments: {
          orderBy: { dueDate: 'asc' },
          select: {
            id: true,
            title: true,
            dueDate: true,
            maxScore: true,
            submissionsCount: true,
            gradedCount: true,
          },
        },
        liveSessions: {
          orderBy: { scheduledAt: 'asc' },
          select: {
            id: true,
            title: true,
            scheduledAt: true,
            duration: true,
            status: true,
            attendeeCount: true,
          },
        },
        _count: {
          select: {
            learners: true,
            assignments: true,
            liveSessions: true,
            announcements: true,
          },
        },
      },
    })

    if (!cohort) {
      return notFoundResponse('Cohort')
    }

    // Verify mentor has access to this cohort
    if (cohort.mentorId !== session.user.id && session.user.role !== 'admin') {
      return forbiddenResponse('You are not assigned to this cohort')
    }

    return successResponse({
      id: cohort.id,
      name: cohort.name,
      status: cohort.status,
      startDate: cohort.startDate,
      endDate: cohort.endDate,
      course: cohort.course,
      learners: cohort.learners.map((cl) => ({
        ...cl.learner,
        progress: cl.progress,
        score: cl.score,
        status: cl.status,
        enrolledAt: cl.enrolledAt,
      })),
      assignments: cohort.assignments,
      liveSessions: cohort.liveSessions,
      stats: {
        learnerCount: cohort._count.learners,
        assignmentCount: cohort._count.assignments,
        sessionCount: cohort._count.liveSessions,
        announcementCount: cohort._count.announcements,
        avgProgress: cohort.avgProgress,
        avgScore: cohort.avgScore,
        completionRate: cohort.completionRate,
        attendanceRate: cohort.attendanceRate,
        activeLearnersCount: cohort.activeLearnersCount,
        atRiskLearnersCount: cohort.atRiskLearnersCount,
      },
    })
  })
}
