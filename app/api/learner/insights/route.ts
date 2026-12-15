import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  requireAuth,
  withApiHandler,
} from '@/app/lib/api-utils'

/**
 * GET /api/learner/insights
 * Get AI-driven personalized insights and recommendations
 */
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireAuth()

    if (session.user.role !== 'learner') {
      return successResponse({
        insights: [],
        recommendations: [],
        weakAreas: [],
        strengths: [],
      })
    }

    // Get user's enrollments with full details
    const enrollments = await prisma.cohortLearner.findMany({
      where: { learnerId: session.user.id },
      include: {
        cohort: {
          include: {
            course: {
              include: {
                modules: {
                  include: {
                    assignments: {
                      include: {
                        submissions: {
                          where: { learnerId: session.user.id },
                          orderBy: { submittedAt: 'desc' },
                          take: 1,
                        },
                      },
                    },
                    contents: true,
                  },
                },
              },
            },
          },
        },
      },
    })

    if (enrollments.length === 0) {
      return successResponse({
        insights: [],
        recommendations: [],
        weakAreas: [],
        strengths: [],
      })
    }

    // Get assignments
    const assignments = await prisma.assignment.findMany({
      where: {
        cohort: {
          learners: {
            some: { learnerId: session.user.id },
          },
        },
      },
      include: {
        submissions: {
          where: { learnerId: session.user.id },
        },
        cohort: {
          select: {
            course: {
              select: {
                title: true,
              },
            },
          },
        },
      },
    })

    // Get content progress
    const contentProgress = await prisma.contentProgress.findMany({
      where: { learnerId: session.user.id },
      include: {
        content: {
          include: {
            module: {
              select: {
                title: true,
                course: {
                  select: {
                    title: true,
                  },
                },
              },
            },
          },
        },
      },
    })

    // Analyze data to generate insights
    const insights = []
    const recommendations = []
    const weakAreas = []
    const strengths = []

    // 1. Assignment Performance Analysis
    const submittedAssignments = assignments.filter((a) => a.submissions.length > 0)
    const pendingAssignments = assignments.filter(
      (a) => a.submissions.length === 0 && new Date(a.dueDate) > new Date()
    )
    const overdueAssignments = assignments.filter(
      (a) => a.submissions.length === 0 && new Date(a.dueDate) <= new Date()
    )

    if (submittedAssignments.length > 0) {
      const avgScore =
        submittedAssignments
          .filter((a) => a.submissions[0].score !== null)
          .reduce((sum, a) => sum + (a.submissions[0].score || 0), 0) /
        submittedAssignments.filter((a) => a.submissions[0].score !== null).length

      if (avgScore >= 80) {
        strengths.push({
          title: 'Strong Assignment Performance',
          description: `You're excelling in assignments with an average score of ${avgScore.toFixed(1)}%`,
          icon: 'trophy',
        })
      } else if (avgScore < 60) {
        weakAreas.push({
          title: 'Assignment Scores Need Improvement',
          description: `Your average assignment score is ${avgScore.toFixed(1)}%. Focus on understanding the material better.`,
          icon: 'alert',
          actionable: true,
        })
        recommendations.push({
          title: 'Improve Assignment Quality',
          description: 'Review feedback from mentors and spend more time on assignments',
          priority: 'high',
        })
      }
    }

    if (pendingAssignments.length > 0) {
      insights.push({
        type: 'warning',
        title: `${pendingAssignments.length} Pending Assignment${pendingAssignments.length > 1 ? 's' : ''}`,
        description: `You have ${pendingAssignments.length} assignment(s) to submit. Stay on track!`,
        icon: 'clipboard',
      })
    }

    if (overdueAssignments.length > 0) {
      insights.push({
        type: 'critical',
        title: `${overdueAssignments.length} Overdue Assignment${overdueAssignments.length > 1 ? 's' : ''}`,
        description: 'Submit these assignments ASAP to avoid falling behind!',
        icon: 'alert-circle',
      })
      recommendations.push({
        title: 'Complete Overdue Assignments',
        description: `Prioritize ${overdueAssignments.length} overdue assignment(s) immediately`,
        priority: 'critical',
      })
    }

    // 2. Content Progress Analysis
    const totalContent = contentProgress.length
    const completedContent = contentProgress.filter((c) => c.isCompleted).length
    const completionRate = totalContent > 0 ? (completedContent / totalContent) * 100 : 0

    if (completionRate < 50) {
      weakAreas.push({
        title: 'Low Content Completion',
        description: `Only ${completionRate.toFixed(0)}% of course content completed`,
        icon: 'book',
        actionable: true,
      })
      recommendations.push({
        title: 'Complete More Course Content',
        description: 'Dedicate 30 minutes daily to course materials',
        priority: 'high',
      })
    } else if (completionRate >= 80) {
      strengths.push({
        title: 'Great Progress on Course Content',
        description: `${completionRate.toFixed(0)}% of content completed - Keep it up!`,
        icon: 'check-circle',
      })
    }

    // 3. Streak Analysis
    const enrollment = enrollments[0]
    if (enrollment.streak > 0) {
      insights.push({
        type: 'success',
        title: `${enrollment.streak}-Day Streak! 🔥`,
        description: "You're building a great learning habit",
        icon: 'flame',
      })
    } else {
      recommendations.push({
        title: 'Start a Learning Streak',
        description: 'Complete at least one activity daily to build momentum',
        priority: 'medium',
      })
    }

    // 4. Ranking Insights
    if (enrollment.rank && enrollment.percentile) {
      if (enrollment.percentile >= 80) {
        insights.push({
          type: 'success',
          title: `Top ${Math.round(100 - enrollment.percentile)}% Performer! 🌟`,
          description: `You're ranked #${enrollment.rank} - Outstanding work!`,
          icon: 'star',
        })
        strengths.push({
          title: 'Excellent Ranking',
          description: `You're performing better than ${enrollment.percentile.toFixed(0)}% of learners`,
          icon: 'trending-up',
        })
      } else if (enrollment.percentile < 40) {
        insights.push({
          type: 'info',
          title: `You're in the bottom ${enrollment.percentile.toFixed(0)}%`,
          description: "There's room for improvement - Let's work on it!",
          icon: 'trending-down',
        })
        recommendations.push({
          title: 'Boost Your Ranking',
          description: 'Complete assignments on time and engage with course content daily',
          priority: 'high',
        })
      }
    }

    // 5. Activity-based recommendations
    const recentActivity = enrollment.lastActivityDate
    if (recentActivity) {
      const daysSinceActivity = Math.floor(
        (Date.now() - new Date(recentActivity).getTime()) / (1000 * 60 * 60 * 24)
      )

      if (daysSinceActivity > 3) {
        insights.push({
          type: 'warning',
          title: 'Been Away for a While?',
          description: `It's been ${daysSinceActivity} days since your last activity. Jump back in!`,
          icon: 'clock',
        })
        recommendations.push({
          title: 'Resume Your Learning Journey',
          description: 'Get back on track with a quick 15-minute session today',
          priority: 'high',
        })
      }
    }

    return successResponse({
      insights,
      recommendations,
      weakAreas,
      strengths,
      stats: {
        totalAssignments: assignments.length,
        submittedAssignments: submittedAssignments.length,
        pendingAssignments: pendingAssignments.length,
        overdueAssignments: overdueAssignments.length,
        contentCompletionRate: completionRate,
        currentStreak: enrollment.streak,
        longestStreak: enrollment.longestStreak,
        rank: enrollment.rank,
        percentile: enrollment.percentile,
      },
    })
  })
}
