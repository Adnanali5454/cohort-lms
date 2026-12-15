import { NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'

// Learner assessments are on by default; set LEARNER_ASSESSMENTS_DISABLED=true to hide them.
const ASSESSMENTS_DISABLED: boolean = process.env.LEARNER_ASSESSMENTS_DISABLED === 'true'

// GET /api/learner/assessments/[id] - Get assessment details
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (ASSESSMENTS_DISABLED) {
    return NextResponse.json({ error: 'Assessments feature is disabled' }, { status: 404 })
  }
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: assessmentId } = await params
    const userId = session.user.id

    // Get assessment
    const assessment = await prisma.assessment.findUnique({
      where: { id: assessmentId },
      include: {
        cohort: {
          include: {
            course: { select: { id: true, title: true } },
          },
        },
        _count: { select: { questions: true } },
        attempts: {
          where: { learnerId: userId },
          orderBy: { createdAt: 'desc' },
          include: {
            answers: {
              include: {
                question: true,
              },
            },
          },
        },
      },
    })

    if (!assessment) {
      return NextResponse.json({ error: 'Assessment not found' }, { status: 404 })
    }

    // Verify learner is enrolled
    const enrollment = await prisma.cohortLearner.findUnique({
      where: {
        cohortId_learnerId: {
          cohortId: assessment.cohortId,
          learnerId: userId,
        },
      },
    })

    if (!enrollment) {
      return NextResponse.json(
        { error: 'Not enrolled in this cohort' },
        { status: 403 }
      )
    }

    const now = new Date()
    const completedAttempts = assessment.attempts.filter(
      att => att.status === 'submitted' || att.status === 'graded'
    )

    // Determine availability
    let available = true
    let availabilityMessage = ''

    if (assessment.availableFrom && now < assessment.availableFrom) {
      available = false
      availabilityMessage = `Available from ${assessment.availableFrom.toLocaleDateString()}`
    }

    if (assessment.availableUntil && now > assessment.availableUntil) {
      available = false
      availabilityMessage = 'Assessment period has ended'
    }

    const canAttempt = available && completedAttempts.length < assessment.maxAttempts
    const inProgressAttempt = assessment.attempts.find(a => a.status === 'in_progress')

    return NextResponse.json({
      assessment: {
        id: assessment.id,
        title: assessment.title,
        description: assessment.description,
        type: assessment.type,
        duration: assessment.duration,
        passingScore: assessment.passingScore,
        maxAttempts: assessment.maxAttempts,
        shuffleQuestions: assessment.shuffleQuestions,
        showResults: assessment.showResults,
        questionCount: assessment._count.questions,
        availableFrom: assessment.availableFrom?.toISOString(),
        availableUntil: assessment.availableUntil?.toISOString(),
        cohort: {
          id: assessment.cohort.id,
          name: assessment.cohort.name,
        },
        course: assessment.cohort.course,
      },
      available,
      availabilityMessage,
      canAttempt,
      attemptsUsed: completedAttempts.length,
      inProgressAttempt: inProgressAttempt ? {
        id: inProgressAttempt.id,
        startedAt: inProgressAttempt.startedAt.toISOString(),
        timeRemaining: assessment.duration * 60 -
          Math.floor((now.getTime() - inProgressAttempt.startedAt.getTime()) / 1000),
      } : null,
      attempts: assessment.attempts.map(attempt => ({
        id: attempt.id,
        status: attempt.status,
        startedAt: attempt.startedAt.toISOString(),
        submittedAt: attempt.submittedAt?.toISOString(),
        score: attempt.score,
        percentage: attempt.percentage,
        passed: attempt.passed,
        timeSpent: attempt.timeSpent,
        // Only include detailed results if showResults is true
        ...(assessment.showResults && attempt.status !== 'in_progress' ? {
          answers: attempt.answers.map(ans => ({
            questionId: ans.questionId,
            answer: ans.answer,
            isCorrect: ans.isCorrect,
            points: ans.points,
          })),
        } : {}),
      })),
    })
  } catch (error) {
    console.error('Learner assessment detail error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch assessment' },
      { status: 500 }
    )
  }
}
