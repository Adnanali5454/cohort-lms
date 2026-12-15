import { NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'

// Learner assessments are on by default; set LEARNER_ASSESSMENTS_DISABLED=true to hide them.
const ASSESSMENTS_DISABLED: boolean = process.env.LEARNER_ASSESSMENTS_DISABLED === 'true'

// POST /api/learner/assessments/[id]/attempt - Start or submit assessment attempt
export async function POST(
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
    const body = await request.json()
    const { action, attemptId, answers } = body

    // Get assessment
    const assessment = await prisma.assessment.findUnique({
      where: { id: assessmentId },
      include: {
        questions: {
          orderBy: { order: 'asc' },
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

    // Check availability
    if (assessment.availableFrom && now < assessment.availableFrom) {
      return NextResponse.json(
        { error: 'Assessment not yet available' },
        { status: 400 }
      )
    }

    if (assessment.availableUntil && now > assessment.availableUntil) {
      return NextResponse.json(
        { error: 'Assessment period has ended' },
        { status: 400 }
      )
    }

    if (action === 'start') {
      // Check for existing in-progress attempt
      const inProgressAttempt = await prisma.assessmentAttempt.findFirst({
        where: {
          assessmentId,
          learnerId: userId,
          status: 'in_progress',
        },
      })

      if (inProgressAttempt) {
        // Return existing attempt with questions
        const questions = assessment.shuffleQuestions
          ? shuffleArray([...assessment.questions])
          : assessment.questions

        return NextResponse.json({
          attempt: {
            id: inProgressAttempt.id,
            startedAt: inProgressAttempt.startedAt.toISOString(),
            timeRemaining: assessment.duration * 60 -
              Math.floor((now.getTime() - inProgressAttempt.startedAt.getTime()) / 1000),
          },
          questions: questions.map(q => ({
            id: q.id,
            type: q.type,
            question: q.question,
            options: q.options,
            points: q.points,
          })),
          totalQuestions: questions.length,
          duration: assessment.duration,
        })
      }

      // Check attempt limit
      const completedAttempts = await prisma.assessmentAttempt.count({
        where: {
          assessmentId,
          learnerId: userId,
          status: { in: ['submitted', 'graded'] },
        },
      })

      if (completedAttempts >= assessment.maxAttempts) {
        return NextResponse.json(
          { error: 'Maximum attempts reached' },
          { status: 400 }
        )
      }

      // Create new attempt
      const attempt = await prisma.assessmentAttempt.create({
        data: {
          assessmentId,
          learnerId: userId,
          status: 'in_progress',
        },
      })

      const questions = assessment.shuffleQuestions
        ? shuffleArray([...assessment.questions])
        : assessment.questions

      return NextResponse.json({
        attempt: {
          id: attempt.id,
          startedAt: attempt.startedAt.toISOString(),
          timeRemaining: assessment.duration * 60,
        },
        questions: questions.map(q => ({
          id: q.id,
          type: q.type,
          question: q.question,
          options: q.options,
          points: q.points,
        })),
        totalQuestions: questions.length,
        duration: assessment.duration,
      })
    }

    if (action === 'submit') {
      if (!attemptId || !answers) {
        return NextResponse.json(
          { error: 'Attempt ID and answers required' },
          { status: 400 }
        )
      }

      // Get the attempt
      const attempt = await prisma.assessmentAttempt.findUnique({
        where: { id: attemptId },
      })

      if (!attempt || attempt.learnerId !== userId) {
        return NextResponse.json({ error: 'Invalid attempt' }, { status: 400 })
      }

      if (attempt.status !== 'in_progress') {
        return NextResponse.json(
          { error: 'Attempt already submitted' },
          { status: 400 }
        )
      }

      // Check if timed out
      const timeSpent = Math.floor(
        (now.getTime() - attempt.startedAt.getTime()) / 1000
      )
      const timedOut = timeSpent > assessment.duration * 60 + 60 // 1 min grace

      // Grade the answers
      let totalScore = 0
      let totalPoints = 0
      const questionMap = new Map(assessment.questions.map(q => [q.id, q]))

      const gradedAnswers = Object.entries(answers as Record<string, unknown>).map(
        ([questionId, answer]) => {
          const question = questionMap.get(questionId)
          if (!question) return null

          totalPoints += question.points
          const correctAnswer = question.correctAnswer as unknown

          let isCorrect = false

          if (question.type === 'multiple_choice' || question.type === 'true_false') {
            isCorrect = JSON.stringify(answer) === JSON.stringify(correctAnswer)
          } else if (question.type === 'multiple_select') {
            const answerSet = new Set(answer as string[])
            const correctSet = new Set(correctAnswer as string[])
            isCorrect = answerSet.size === correctSet.size &&
              [...answerSet].every(a => correctSet.has(a))
          } else if (question.type === 'short_answer') {
            // Simple case-insensitive comparison
            isCorrect = String(answer).toLowerCase().trim() ===
              String(correctAnswer).toLowerCase().trim()
          }

          const points = isCorrect ? question.points : 0
          totalScore += points

          return {
            attemptId,
            questionId,
            answer: answer as object,
            isCorrect,
            points,
          }
        }
      ).filter(Boolean)

      // Calculate percentage
      const percentage = totalPoints > 0
        ? Math.round((totalScore / totalPoints) * 100)
        : 0
      const passed = percentage >= assessment.passingScore

      // Save answers and update attempt
      await prisma.$transaction([
        prisma.assessmentAnswer.createMany({
          data: gradedAnswers as { attemptId: string; questionId: string; answer: object; isCorrect: boolean; points: number }[],
        }),
        prisma.assessmentAttempt.update({
          where: { id: attemptId },
          data: {
            status: timedOut ? 'timed_out' : 'submitted',
            submittedAt: now,
            score: totalScore,
            percentage,
            passed,
            timeSpent,
          },
        }),
      ])

      return NextResponse.json({
        success: true,
        result: {
          score: totalScore,
          totalPoints,
          percentage,
          passed,
          timeSpent,
          timedOut,
          ...(assessment.showResults ? {
            correctAnswers: gradedAnswers.filter(a => a?.isCorrect).length,
            totalQuestions: assessment.questions.length,
          } : {}),
        },
      })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error('Assessment attempt error:', error)
    return NextResponse.json(
      { error: 'Failed to process attempt' },
      { status: 500 }
    )
  }
}

// Helper function to shuffle array
function shuffleArray<T>(array: T[]): T[] {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]]
  }
  return array
}
