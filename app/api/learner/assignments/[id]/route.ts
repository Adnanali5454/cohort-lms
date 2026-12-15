import { NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'

// GET /api/learner/assignments/[id] - Get assignment details
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: assignmentId } = await params
    const userId = session.user.id

    // Get assignment
    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: {
        cohort: {
          include: {
            course: { select: { id: true, title: true } },
            mentor: { select: { id: true, name: true, avatarUrl: true } },
          },
        },
        course: { select: { id: true, title: true } },
        submissions: {
          where: { learnerId: userId },
          orderBy: { submittedAt: 'desc' },
        },
      },
    })

    if (!assignment) {
      return NextResponse.json({ error: 'Assignment not found' }, { status: 404 })
    }

    // Verify learner is enrolled (cohort-based or course-based)
    let isEnrolled = false
    if (assignment.cohortId) {
      const enrollment = await prisma.cohortLearner.findUnique({
        where: {
          cohortId_learnerId: {
            cohortId: assignment.cohortId,
            learnerId: userId,
          },
        },
      })
      isEnrolled = !!enrollment
    } else if (assignment.courseId) {
      // Course-based: check if learner is enrolled in any cohort of this course
      const enrollment = await prisma.cohortLearner.findFirst({
        where: {
          learnerId: userId,
          cohort: { courseId: assignment.courseId },
        },
      })
      isEnrolled = !!enrollment
    }

    if (!isEnrolled) {
      return NextResponse.json(
        { error: 'Not enrolled in this assignment' },
        { status: 403 }
      )
    }

    const submission = assignment.submissions[0]
    const now = new Date()

    let status: string
    if (submission) {
      status = submission.status === 'graded' ? 'graded' : 'submitted'
    } else if (now > assignment.dueDate) {
      status = 'overdue'
    } else {
      status = 'pending'
    }

    return NextResponse.json({
      assignment: {
        id: assignment.id,
        title: assignment.title,
        description: assignment.description,
        dueDate: assignment.dueDate.toISOString(),
        maxScore: assignment.maxScore,
        submissionType: assignment.submissionType,
        status,
        attachmentUrls: assignment.attachmentUrls,
        cohort: assignment.cohort
          ? { id: assignment.cohort.id, name: assignment.cohort.name }
          : null,
        course: assignment.cohort?.course ?? assignment.course ?? null,
        mentor: assignment.cohort?.mentor ?? null,
      },
      submission: submission ? {
        id: submission.id,
        content: submission.content,
        fileUrl: submission.fileUrl,
        submittedAt: submission.submittedAt.toISOString(),
        status: submission.status,
        score: submission.score,
        feedback: submission.feedback,
        gradedAt: submission.gradedAt?.toISOString(),
      } : null,
      canSubmit: !submission,
      canResubmit: submission && submission.status !== 'graded',
    })
  } catch (error) {
    console.error('Learner assignment detail error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch assignment' },
      { status: 500 }
    )
  }
}
