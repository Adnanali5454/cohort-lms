import { NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'

// GET /api/learner/courses/[id] - Get course details for learner
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: courseId } = await params
    const userId = session.user.id

    // Verify learner is enrolled in a cohort for this course
    const enrollment = await prisma.cohortLearner.findFirst({
      where: {
        learnerId: userId,
        cohort: { courseId },
      },
      include: {
        cohort: {
          include: {
            mentor: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
            assignments: {
              orderBy: [{ order: 'asc' }, { dueDate: 'asc' }],
            },
            assessments: {
              where: { status: 'published' },
              orderBy: { createdAt: 'desc' },
              include: {
                _count: { select: { questions: true } },
              },
            },
            liveSessions: {
              orderBy: { scheduledAt: 'asc' },
            },
          },
        },
      },
    })

    if (!enrollment) {
      return NextResponse.json(
        { error: 'Not enrolled in this course' },
        { status: 403 }
      )
    }

    // Get course with modules and content
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        modules: {
          include: {
            contents: {
              where: { audience: { in: ['all', 'learner'] } },
              orderBy: { order: 'asc' },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
    })

    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    }

    // Get content progress
    const contentProgress = await prisma.contentProgress.findMany({
      where: {
        learnerId: userId,
        content: { module: { courseId } },
      },
    })

    const progressMap = new Map(
      contentProgress.map(cp => [cp.contentId, cp])
    )

    // Get submissions
    const submissions = await prisma.submission.findMany({
      where: {
        learnerId: userId,
        assignment: { cohortId: enrollment.cohortId },
      },
    })

    const submissionMap = new Map(submissions.map(s => [s.assignmentId, s]))

    // Get assessment attempts
    const attempts = await prisma.assessmentAttempt.findMany({
      where: {
        learnerId: userId,
        assessment: { cohortId: enrollment.cohortId },
      },
      orderBy: { createdAt: 'desc' },
    })

    const attemptMap = new Map<string, typeof attempts>()
    attempts.forEach(a => {
      const existing = attemptMap.get(a.assessmentId) || []
      existing.push(a)
      attemptMap.set(a.assessmentId, existing)
    })

    // Build modules with progress
    const modulesWithProgress = course.modules.map(module => {
      const completedContent = module.contents.filter(c => {
        const progress = progressMap.get(c.id)
        return progress?.isCompleted
      }).length

      return {
        id: module.id,
        title: module.title,
        description: module.description,
        order: module.order,
        duration: module.duration,
        isCompleted: completedContent === module.contents.length && module.contents.length > 0,
        completedContentCount: completedContent,
        totalContentCount: module.contents.length,
        contents: module.contents.map(content => {
          const progress = progressMap.get(content.id)
          return {
            id: content.id,
            title: content.title,
            type: content.type,
            url: content.url,
            duration: content.duration,
            order: content.order,
            isCompleted: progress?.isCompleted || false,
            progress: progress?.progress || 0,
            lastPosition: progress?.lastPosition,
          }
        }),
      }
    })

    // Build assignments with submission status
    const assignmentsWithStatus = enrollment.cohort.assignments.map(a => {
      const submission = submissionMap.get(a.id)
      return {
        id: a.id,
        title: a.title,
        description: a.description,
        dueDate: a.dueDate.toISOString(),
        maxScore: a.maxScore,
        submissionType: a.submissionType,
        status: submission
          ? submission.status === 'graded' ? 'graded' : 'submitted'
          : new Date() > a.dueDate ? 'overdue' : 'pending',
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

    // Build assessments with attempt status
    const assessmentsWithStatus = enrollment.cohort.assessments.map(a => {
      const assessmentAttempts = attemptMap.get(a.id) || []
      const lastAttempt = assessmentAttempts[0]
      const completedAttempts = assessmentAttempts.filter(
        att => att.status === 'submitted' || att.status === 'graded'
      )

      return {
        id: a.id,
        title: a.title,
        description: a.description,
        type: a.type,
        duration: a.duration,
        passingScore: a.passingScore,
        maxAttempts: a.maxAttempts,
        questionCount: a._count.questions,
        availableFrom: a.availableFrom?.toISOString(),
        availableUntil: a.availableUntil?.toISOString(),
        attemptsUsed: completedAttempts.length,
        canAttempt: completedAttempts.length < a.maxAttempts,
        lastAttempt: lastAttempt ? {
          id: lastAttempt.id,
          status: lastAttempt.status,
          score: lastAttempt.score,
          percentage: lastAttempt.percentage,
          passed: lastAttempt.passed,
          submittedAt: lastAttempt.submittedAt?.toISOString(),
        } : null,
      }
    })

    // Calculate overall progress
    const totalContent = course.modules.reduce(
      (sum, m) => sum + m.contents.length, 0
    )
    const completedContent = contentProgress.filter(cp => cp.isCompleted).length
    const progressPercentage = totalContent > 0
      ? Math.round((completedContent / totalContent) * 100)
      : 0

    return NextResponse.json({
      course: {
        id: course.id,
        title: course.title,
        description: course.description,
        duration: course.duration,
        type: course.type,
        thumbnailUrl: course.thumbnailUrl,
      },
      cohort: {
        id: enrollment.cohort.id,
        name: enrollment.cohort.name,
        status: enrollment.cohort.status,
        startDate: enrollment.cohort.startDate.toISOString(),
        endDate: enrollment.cohort.endDate.toISOString(),
        mentor: enrollment.cohort.mentor,
      },
      enrollment: {
        id: enrollment.id,
        progress: progressPercentage,
        score: enrollment.score,
        status: enrollment.status,
        enrolledAt: enrollment.enrolledAt.toISOString(),
        completedAt: enrollment.completedAt?.toISOString(),
      },
      modules: modulesWithProgress,
      assignments: assignmentsWithStatus,
      assessments: assessmentsWithStatus,
      sessions: enrollment.cohort.liveSessions.map(s => ({
        id: s.id,
        title: s.title,
        description: s.description,
        scheduledAt: s.scheduledAt.toISOString(),
        duration: s.duration,
        status: s.status,
        meetingLink: s.meetingLink,
        recordingUrl: s.recordingUrl,
      })),
    })
  } catch (error) {
    console.error('Learner course detail error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch course details' },
      { status: 500 }
    )
  }
}
