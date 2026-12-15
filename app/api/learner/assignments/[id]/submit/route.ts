import { NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'

// POST /api/learner/assignments/[id]/submit - Submit assignment
export async function POST(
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
    const body = await request.json()

    // Validate request body
    const { content, fileUrl } = body

    // Get assignment
    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: {
        cohort: true,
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

    // Check if past due date
    const now = new Date()
    if (now > assignment.dueDate) {
      return NextResponse.json(
        { error: 'Assignment deadline has passed' },
        { status: 400 }
      )
    }

    // Check for existing submission
    const existingSubmission = await prisma.submission.findUnique({
      where: {
        assignmentId_learnerId: {
          assignmentId,
          learnerId: userId,
        },
      },
    })

    // Validate submission based on type
    if (assignment.submissionType === 'file' && !fileUrl) {
      return NextResponse.json(
        { error: 'File upload required for this assignment' },
        { status: 400 }
      )
    }

    if (assignment.submissionType === 'text' && !content) {
      return NextResponse.json(
        { error: 'Text content required for this assignment' },
        { status: 400 }
      )
    }

    if (assignment.submissionType === 'link' && !content) {
      return NextResponse.json(
        { error: 'Link required for this assignment' },
        { status: 400 }
      )
    }

    let submission

    if (existingSubmission) {
      // Can only update if still pending review
      if (existingSubmission.status === 'graded') {
        return NextResponse.json(
          { error: 'Cannot update a graded submission' },
          { status: 400 }
        )
      }

      // Update existing submission
      submission = await prisma.submission.update({
        where: { id: existingSubmission.id },
        data: {
          content,
          fileUrl,
          submittedAt: new Date(),
        },
      })
    } else {
      // Create new submission
      submission = await prisma.submission.create({
        data: {
          assignmentId,
          learnerId: userId,
          content,
          fileUrl,
          status: 'pending_review',
        },
      })

      // Update assignment submission count
      await prisma.assignment.update({
        where: { id: assignmentId },
        data: { submissionsCount: { increment: 1 } },
      })
    }

    // Create notification for mentor
    if (assignment.cohort?.mentorId) {
      await prisma.notification.create({
        data: {
          userId: assignment.cohort.mentorId,
          type: 'assignment',
          title: 'New Submission',
          message: `${session.user.name} submitted "${assignment.title}"`,
          metadata: {
            assignmentId,
            submissionId: submission.id,
            learnerId: userId,
          },
        },
      })
    }

    return NextResponse.json({
      success: true,
      submission: {
        id: submission.id,
        content: submission.content,
        fileUrl: submission.fileUrl,
        submittedAt: submission.submittedAt.toISOString(),
        status: submission.status,
      },
    })
  } catch (error) {
    console.error('Submit assignment error:', error)
    return NextResponse.json(
      { error: 'Failed to submit assignment' },
      { status: 500 }
    )
  }
}
