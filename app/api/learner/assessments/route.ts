import { NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'

// Learner assessments are on by default; set LEARNER_ASSESSMENTS_DISABLED=true to hide them.
const ASSESSMENTS_DISABLED: boolean = process.env.LEARNER_ASSESSMENTS_DISABLED === 'true'

// GET /api/learner/assessments - Get all assessments for learner
export async function GET(request: Request) {
  if (ASSESSMENTS_DISABLED) {
    return NextResponse.json({ error: 'Assessments feature is disabled' }, { status: 404 })
  }
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id
    const { searchParams } = new URL(request.url)
    const cohortId = searchParams.get('cohortId')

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
      return NextResponse.json({ assessments: [] })
    }

    // Get assessments for enrolled cohorts
    const assessments = await prisma.assessment.findMany({
      where: {
        cohortId: { in: cohortIds },
        status: 'published',
      },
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
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    const now = new Date()

    // Build assessment list
    const assessmentList = assessments.map(a => {
      const completedAttempts = a.attempts.filter(
        att => att.status === 'submitted' || att.status === 'graded'
      )
      const lastAttempt = a.attempts[0]
      const bestAttempt = completedAttempts.reduce((best, curr) => {
        if (!best || (curr.percentage ?? 0) > (best.percentage ?? 0)) return curr
        return best
      }, null as typeof completedAttempts[0] | null)

      // Determine availability
      let available = true
      let availabilityMessage = ''

      if (a.availableFrom && now < a.availableFrom) {
        available = false
        availabilityMessage = `Available from ${a.availableFrom.toLocaleDateString()}`
      }

      if (a.availableUntil && now > a.availableUntil) {
        available = false
        availabilityMessage = 'Assessment period has ended'
      }

      const canAttempt = available && completedAttempts.length < a.maxAttempts

      let status: string
      if (lastAttempt?.status === 'in_progress') {
        status = 'in_progress'
      } else if (completedAttempts.length >= a.maxAttempts) {
        status = 'completed'
      } else if (!available) {
        status = 'unavailable'
      } else {
        status = 'available'
      }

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
        cohort: {
          id: a.cohort.id,
          name: a.cohort.name,
        },
        course: a.cohort.course,
        status,
        available,
        availabilityMessage,
        canAttempt,
        attemptsUsed: completedAttempts.length,
        inProgressAttempt: lastAttempt?.status === 'in_progress' ? {
          id: lastAttempt.id,
          startedAt: lastAttempt.startedAt.toISOString(),
        } : null,
        bestAttempt: bestAttempt ? {
          id: bestAttempt.id,
          score: bestAttempt.score,
          percentage: bestAttempt.percentage,
          passed: bestAttempt.passed,
          submittedAt: bestAttempt.submittedAt?.toISOString(),
        } : null,
        lastAttempt: lastAttempt && lastAttempt.status !== 'in_progress' ? {
          id: lastAttempt.id,
          score: lastAttempt.score,
          percentage: lastAttempt.percentage,
          passed: lastAttempt.passed,
          submittedAt: lastAttempt.submittedAt?.toISOString(),
        } : null,
      }
    })

    // Calculate summary
    const summary = {
      total: assessmentList.length,
      available: assessmentList.filter(a => a.status === 'available').length,
      inProgress: assessmentList.filter(a => a.status === 'in_progress').length,
      completed: assessmentList.filter(a => a.status === 'completed').length,
      passed: assessmentList.filter(a => a.bestAttempt?.passed).length,
    }

    return NextResponse.json({
      assessments: assessmentList,
      summary,
    })
  } catch (error) {
    console.error('Learner assessments error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch assessments' },
      { status: 500 }
    )
  }
}
