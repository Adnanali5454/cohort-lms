import { NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'

// GET /api/learner/progress - Get content progress
export async function GET(request: Request) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id
    const { searchParams } = new URL(request.url)
    const courseId = searchParams.get('courseId')

    // Get enrolled courses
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
                  orderBy: { order: 'asc' },
                },
              },
            },
          },
        },
      },
    })

    const courseIds = [...new Set(enrollments.map(e => e.cohort.courseId))]

    // Filter by specific course if provided
    const filteredCourseIds = courseId
      ? courseIds.filter(id => id === courseId)
      : courseIds

    // Get content progress
    const progress = await prisma.contentProgress.findMany({
      where: {
        learnerId: userId,
        content: {
          module: { courseId: { in: filteredCourseIds } },
        },
      },
      include: {
        content: {
          include: {
            module: {
              include: {
                course: { select: { id: true, title: true } },
              },
            },
          },
        },
      },
    })

    // Build progress map by course
    const progressByContent = new Map(progress.map(p => [p.contentId, p]))

    // Build course progress summaries
    const courseSummaries = enrollments.map(enrollment => {
      const course = enrollment.cohort.course
      let totalContent = 0
      let completedContent = 0
      let totalDuration = 0
      let completedDuration = 0

      const modules = course.modules.map(module => {
        const moduleTotal = module.contents.length
        const moduleCompleted = module.contents.filter(c => {
          const p = progressByContent.get(c.id)
          return p?.isCompleted
        }).length

        totalContent += moduleTotal
        completedContent += moduleCompleted

        return {
          id: module.id,
          title: module.title,
          order: module.order,
          totalContent: moduleTotal,
          completedContent: moduleCompleted,
          progress: moduleTotal > 0 ? Math.round((moduleCompleted / moduleTotal) * 100) : 0,
          contents: module.contents.map(content => {
            const p = progressByContent.get(content.id)
            // Parse duration if it's in "XX min" format
            const durationMinutes = content.duration
              ? parseInt(content.duration.replace(/\D/g, '')) || 0
              : 0
            totalDuration += durationMinutes
            if (p?.isCompleted) completedDuration += durationMinutes

            return {
              id: content.id,
              title: content.title,
              type: content.type,
              duration: content.duration,
              isCompleted: p?.isCompleted || false,
              progress: p?.progress || 0,
              lastPosition: p?.lastPosition,
              completedAt: p?.completedAt?.toISOString(),
            }
          }),
        }
      })

      const overallProgress = totalContent > 0
        ? Math.round((completedContent / totalContent) * 100)
        : 0

      return {
        courseId: course.id,
        courseTitle: course.title,
        cohortId: enrollment.cohortId,
        cohortName: enrollment.cohort.name,
        totalContent,
        completedContent,
        overallProgress,
        totalDuration,
        completedDuration,
        modules,
      }
    })

    // Filter if courseId specified
    const filteredSummaries = courseId
      ? courseSummaries.filter(s => s.courseId === courseId)
      : courseSummaries

    return NextResponse.json({
      progress: filteredSummaries,
      summary: {
        totalCourses: filteredSummaries.length,
        averageProgress: filteredSummaries.length > 0
          ? Math.round(
            filteredSummaries.reduce((sum, s) => sum + s.overallProgress, 0) /
            filteredSummaries.length
          )
          : 0,
      },
    })
  } catch (error) {
    console.error('Learner progress error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch progress' },
      { status: 500 }
    )
  }
}

// POST /api/learner/progress - Update content progress
export async function POST(request: Request) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id
    const body = await request.json()
    const { contentId, progress, lastPosition, isCompleted } = body

    if (!contentId) {
      return NextResponse.json(
        { error: 'Content ID required' },
        { status: 400 }
      )
    }

    // Verify content exists and learner has access
    const content = await prisma.content.findUnique({
      where: { id: contentId },
      include: {
        module: {
          include: {
            course: {
              include: {
                cohorts: {
                  where: {
                    learners: { some: { learnerId: userId } },
                  },
                },
              },
            },
          },
        },
      },
    })

    if (!content) {
      return NextResponse.json({ error: 'Content not found' }, { status: 404 })
    }

    if (content.module.course.cohorts.length === 0) {
      return NextResponse.json(
        { error: 'Not enrolled in this course' },
        { status: 403 }
      )
    }

    // Upsert progress
    const contentProgress = await prisma.contentProgress.upsert({
      where: {
        learnerId_contentId: {
          learnerId: userId,
          contentId,
        },
      },
      update: {
        progress: progress ?? undefined,
        lastPosition: lastPosition ?? undefined,
        isCompleted: isCompleted ?? undefined,
        completedAt: isCompleted ? new Date() : undefined,
      },
      create: {
        learnerId: userId,
        contentId,
        progress: progress ?? 0,
        lastPosition: lastPosition ?? null,
        isCompleted: isCompleted ?? false,
        completedAt: isCompleted ? new Date() : null,
      },
    })

    // Update cohort learner progress if completing content
    if (isCompleted) {
      // Recalculate overall progress
      const course = content.module.course
      const totalContent = await prisma.content.count({
        where: { module: { courseId: course.id } },
      })

      const completedContent = await prisma.contentProgress.count({
        where: {
          learnerId: userId,
          isCompleted: true,
          content: { module: { courseId: course.id } },
        },
      })

      const overallProgress = totalContent > 0
        ? Math.round((completedContent / totalContent) * 100)
        : 0

      // Update all enrollments for this course
      await prisma.cohortLearner.updateMany({
        where: {
          learnerId: userId,
          cohort: { courseId: course.id },
        },
        data: {
          progress: overallProgress,
          completedAt: overallProgress >= 100 ? new Date() : null,
        },
      })
    }

    return NextResponse.json({
      success: true,
      progress: {
        id: contentProgress.id,
        contentId: contentProgress.contentId,
        progress: contentProgress.progress,
        lastPosition: contentProgress.lastPosition,
        isCompleted: contentProgress.isCompleted,
        completedAt: contentProgress.completedAt?.toISOString(),
      },
    })
  } catch (error) {
    console.error('Update progress error:', error)
    return NextResponse.json(
      { error: 'Failed to update progress' },
      { status: 500 }
    )
  }
}
