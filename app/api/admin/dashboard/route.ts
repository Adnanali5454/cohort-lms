import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
} from '@/app/lib/api-utils'
import {
  computeOrgAttendance,
  computeOrgCsat,
  computeOrgNps,
  lastNDays,
} from '@/app/lib/analytics'

// Dashboard summary cards use a rolling 30-day window so they reflect
// "the last month" of activity rather than lifetime totals.
const DASHBOARD_WINDOW_DAYS = 30

export async function GET() {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])

    const organizationId = session.user.organizationId
    if (!organizationId && session.user.role !== 'super_admin') {
      throw { error: 'No organization associated with your account. Please complete signup.', status: 403 }
    }
    if (!organizationId) {
      throw { error: 'Organization context required', status: 400 }
    }

    // Get current user's onboarding status
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { onboardingCompleted: true },
    })

    // Get all users
    const users = await prisma.user.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        avatarUrl: true,
        createdAt: true,
        lastLogin: true,
      },
    })

    // Get all courses
    const courses = await prisma.course.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { modules: true, cohorts: true },
        },
        cohorts: {
          where: { status: 'active' },
          select: { _count: { select: { learners: true } } },
        },
      },
    })

    // Get all cohorts
    const cohorts = await prisma.cohort.findMany({
      where: { organizationId },
      orderBy: { startDate: 'desc' },
      include: {
        course: { select: { id: true, title: true } },
        mentor: { select: { id: true, name: true } },
        _count: { select: { learners: true } },
      },
    })

    // Get all feedback
    const feedbackItems = await prisma.feedback.findMany({
      where: {
        user: { organizationId },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true } },
      },
    })

    // Get all placements
    const placements = await prisma.placement.findMany({
      where: {
        course: { organizationId },
      },
      orderBy: { placementDate: 'desc' },
      include: {
        user: { select: { id: true, name: true } },
        course: { select: { id: true, title: true } },
      },
    })

    // Calculate report stats
    const activeCoursesCount = courses.filter(c => c.status === 'active').length
    const activeCohortsCount = cohorts.filter(c => c.status === 'active').length
    const completedCohortsCount = cohorts.filter(c => c.status === 'completed').length

    const totalLearners = users.filter(u => u.role === 'learner').length
    const totalMentors = users.filter(u => u.role === 'mentor').length
    const totalAdmins = users.filter(u => u.role === 'admin').length

    const avgCompletion = cohorts.length > 0
      ? Math.round(cohorts.reduce((sum, c) => sum + (c.avgProgress || 0), 0) / cohorts.length)
      : 0

    // Real NPS / CSAT / attendance for the last 30 days — matches the
    // Reports section so the summary cards on the dashboard never drift.
    const [nps, csat, attendance] = await Promise.all([
      computeOrgNps(organizationId, lastNDays(DASHBOARD_WINDOW_DAYS)),
      computeOrgCsat(organizationId, lastNDays(DASHBOARD_WINDOW_DAYS)),
      computeOrgAttendance(organizationId, lastNDays(DASHBOARD_WINDOW_DAYS)),
    ])

    const avgAttendance = attendance.averageAttendanceRate

    // Format data for frontend
    const formattedCourses = courses.map(c => ({
      id: c.id,
      title: c.title,
      description: c.description || '',
      duration: c.duration || '',
      type: c.type as 'live' | 'hybrid' | 'recorded',
      moduleCount: c._count.modules,
      assignmentCount: c.assignmentCount || 0,
      assessmentCount: 0,
      certificateEnabled: true,
      status: c.status as 'draft' | 'active' | 'archived',
      activeCohorts: c.activeCohorts || 0,
      totalLearners: c.totalLearners || 0,
      createdAt: c.createdAt.toISOString(),
    }))

    const formattedCohorts = cohorts.map(c => ({
      id: c.id,
      name: c.name,
      courseId: c.courseId,
      courseName: c.course.title,
      mentorId: c.mentorId || '',
      mentorName: c.mentor?.name || 'Unassigned',
      startDate: c.startDate.toISOString(),
      endDate: c.endDate.toISOString(),
      status: c.status as 'upcoming' | 'active' | 'completed' | 'archived',
      learnerCount: c._count.learners,
      maxLearners: 50,
      averageProgress: c.avgProgress || 0,
      averageAttendance: c.attendanceRate || 0,
    }))

    const formattedFeedback = feedbackItems.map(f => ({
      id: f.id,
      userId: f.userId,
      userName: f.user.name,
      type: f.type as 'course' | 'session',
      courseId: f.targetId,
      courseName: '',
      rating: f.rating,
      npsScore: f.npsScore || 0,
      comment: f.comment || '',
      createdAt: f.createdAt.toISOString(),
    }))

    const formattedPlacements = placements.map(p => ({
      id: p.id,
      userId: p.userId,
      userName: p.user.name,
      courseId: p.courseId,
      courseName: p.course.title,
      cohortName: p.cohortName,
      company: p.company,
      role: p.role,
      ctc: parseInt(p.ctc || '0', 10),
      placementDate: p.placementDate.toISOString(),
      mentorNotes: null,
    }))

    return successResponse({
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        role: 'admin',
        avatarUrl: session.user.avatarUrl,
        onboardingCompleted: currentUser?.onboardingCompleted ?? false,
      },
      users: users.map(u => ({
        ...u,
        status: u.status as 'active' | 'inactive',
        createdAt: u.createdAt.toISOString(),
        lastLogin: u.lastLogin?.toISOString() || null,
      })),
      courses: formattedCourses,
      cohorts: formattedCohorts,
      feedback: formattedFeedback,
      placements: formattedPlacements,
      reports: {
        overview: {
          totalUsers: users.length,
          totalLearners,
          totalMentors,
          totalAdmins,
          activeCourses: activeCoursesCount,
          activeCohorts: activeCohortsCount,
          completedCohorts: completedCohortsCount,
          totalPlacements: placements.length,
        },
        completionMetrics: {
          averageCompletionRate: avgCompletion,
          averageAttendance: avgAttendance,
          averageNps: nps.npsScore,
          // CSAT on the same 0–10 scale as the Reports section, so the
          // two surfaces report the same number. The UI label is updated
          // to "/10" to match.
          averageCsat: csat.csatScore,
        },
        monthlyEnrollments: [],
        placementsByMonth: [],
      },
    })
  })
}
