import { NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'

export const dynamic = 'force-dynamic'

// GET /api/learner/assignments - Get all assignments for learner
export async function GET(request: Request) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id
    const { searchParams } = new URL(request.url)
    const cohortId = searchParams.get('cohortId')
    const status = searchParams.get('status') // pending, submitted, graded, overdue
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '10', 10)))
    const skip = (page - 1) * limit
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    // Get all cohort enrollments
    const enrollments = await prisma.cohortLearner.findMany({
      where: {
        learnerId: userId,
        ...(cohortId ? { cohortId } : {}),
      },
      select: { cohortId: true },
    })

    const cohortIds = enrollments.map(e => e.cohortId)

    if (cohortIds.length === 0) {
      return NextResponse.json({ assignments: [], summary: { total: 0, pending: 0, submitted: 0, graded: 0, overdue: 0 } })
    }

    // Get courseIds for course-based assignment lookup
    const cohorts = await prisma.cohort.findMany({
      where: { id: { in: cohortIds } },
      select: { courseId: true },
    })
    const courseIds = [...new Set(cohorts.map(c => c.courseId))]

    const where: any = {
      OR: [
        { cohortId: { in: cohortIds } },
        { courseId: { in: courseIds }, cohortId: null },
      ],
    }

    if (startDate || endDate) {
      where.createdAt = {
        ...(startDate ? { gte: new Date(startDate) } : {}),
        ...(endDate ? { lte: new Date(`${endDate}T23:59:59.999Z`) } : {}),
      }
    }

    // Get assignments for enrolled cohorts OR course-level assignments
    const assignments = await prisma.assignment.findMany({
      where,
      include: {
        cohort: {
          include: {
            course: { select: { id: true, title: true } },
          },
        },
        course: { select: { id: true, title: true } },
        submissions: {
          where: { learnerId: userId },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    })

    // Build assignment list with status
    const now = new Date()
    const assignmentList = assignments.map(a => {
      const submission = a.submissions[0]
      let assignmentStatus: string

      if (submission) {
        assignmentStatus = submission.status === 'graded' ? 'graded' : 'submitted'
      } else if (now > a.dueDate) {
        assignmentStatus = 'overdue'
      } else {
        assignmentStatus = 'pending'
      }

      return {
        id: a.id,
        title: a.title,
        description: a.description,
        dueDate: a.dueDate.toISOString(),
        maxScore: a.maxScore,
        submissionType: a.submissionType,
        status: assignmentStatus,
        cohort: a.cohort ? { id: a.cohort.id, name: a.cohort.name } : null,
        course: a.cohort?.course ?? a.course,
        submission: submission ? {
          id: submission.id,
          submittedAt: submission.submittedAt.toISOString(),
          status: submission.status,
          score: submission.score,
          feedback: submission.feedback,
          fileUrl: submission.fileUrl,
        } : null,
      }
    })

    // Filter by status if provided
    const filteredAssignments = status
      ? assignmentList.filter(a => a.status === status)
      : assignmentList

    // Calculate summary
    const summary = {
      total: assignmentList.length,
      pending: assignmentList.filter(a => a.status === 'pending').length,
      submitted: assignmentList.filter(a => a.status === 'submitted').length,
      graded: assignmentList.filter(a => a.status === 'graded').length,
      overdue: assignmentList.filter(a => a.status === 'overdue').length,
    }

    const total = filteredAssignments.length
    const paginatedAssignments = filteredAssignments.slice(skip, skip + limit)

    return NextResponse.json({
      assignments: paginatedAssignments,
      summary,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: page * limit < total,
      }
    })
  } catch (error) {
    console.error('Learner assignments error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch assignments' },
      { status: 500 }
    )
  }
}
