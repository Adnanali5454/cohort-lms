import { NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'

// GET /api/learner/courses - Get all enrolled courses
export async function GET() {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id

    // Get all cohort enrollments with course data
    const enrollments = await prisma.cohortLearner.findMany({
      where: { learnerId: userId },
      include: {
        cohort: {
          include: {
            course: {
              include: {
                modules: {
                  include: {
                    contents: {
                      where: { audience: { in: ['all', 'learner'] } },
                    },
                  },
                },
              },
            },
            mentor: {
              select: { id: true, name: true, avatarUrl: true },
            },
          },
        },
      },
      orderBy: { enrolledAt: 'desc' },
    })

    // Get content progress for all courses
    const courseIds = [...new Set(enrollments.map(e => e.cohort.courseId))]
    const contentProgress = await prisma.contentProgress.findMany({
      where: {
        learnerId: userId,
        content: {
          module: { courseId: { in: courseIds } },
        },
      },
    })

    const completedContentByCourse = new Map<string, Set<string>>()
    contentProgress.forEach(cp => {
      if (cp.isCompleted) {
        // We need to figure out which course this content belongs to
        // This is handled in the enrollment loop below
      }
    })

    const completedContentIds = new Set(
      contentProgress.filter(cp => cp.isCompleted).map(cp => cp.contentId)
    )

    // Build courses with progress
    const courses = enrollments.map(enrollment => {
      const course = enrollment.cohort.course
      const cohort = enrollment.cohort

      // Calculate progress for this course
      const totalContent = course.modules.reduce(
        (sum, m) => sum + m.contents.length, 0
      )
      const completedContent = course.modules.reduce(
        (sum, m) => sum + m.contents.filter(c => completedContentIds.has(c.id)).length, 0
      )
      const progressPercentage = totalContent > 0
        ? Math.round((completedContent / totalContent) * 100)
        : 0

      return {
        id: course.id,
        title: course.title,
        description: course.description,
        duration: course.duration,
        type: course.type,
        thumbnailUrl: course.thumbnailUrl,
        moduleCount: course.modules.length,
        enrollment: {
          id: enrollment.id,
          cohortId: cohort.id,
          cohortName: cohort.name,
          progress: progressPercentage,
          score: enrollment.score,
          status: enrollment.status,
          enrolledAt: enrollment.enrolledAt.toISOString(),
          completedAt: enrollment.completedAt?.toISOString(),
        },
        cohort: {
          id: cohort.id,
          name: cohort.name,
          status: cohort.status,
          startDate: cohort.startDate.toISOString(),
          endDate: cohort.endDate.toISOString(),
          mentor: cohort.mentor,
        },
      }
    })

    // Group by status
    const activeCourses = courses.filter(c => c.cohort.status === 'active')
    const completedCourses = courses.filter(c => c.enrollment.completedAt !== undefined)
    const upcomingCourses = courses.filter(c => c.cohort.status === 'upcoming')

    return NextResponse.json({
      courses,
      summary: {
        total: courses.length,
        active: activeCourses.length,
        completed: completedCourses.length,
        upcoming: upcomingCourses.length,
      },
    })
  } catch (error) {
    console.error('Learner courses error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch courses' },
      { status: 500 }
    )
  }
}
