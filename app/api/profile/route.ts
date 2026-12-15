import prisma from '@/app/lib/prisma'
import bcrypt from 'bcryptjs'
import { withApiHandler, requireAuth, successResponse, errorResponse } from '@/app/lib/api-utils'

// GET /api/profile - Get comprehensive user profile data
export async function GET() {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id

    const [user, preference] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              slug: true,
              logoUrl: true,
              description: true,
              website: true,
              address: true,
              phone: true,
              email: true,
              primaryColor: true,
              secondaryColor: true,
            },
          },
        },
      }),
      prisma.userPreference.findUnique({
        where: { userId },
      }),
    ])

    if (!user) {
      return errorResponse('User not found', 404)
    }

    // Base profile data for all roles
    const baseProfile = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      bio: user.bio,
      role: user.role,
      status: user.status,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt,
      lastLogin: user.lastLogin,
      organization: user.organization,
      hasPassword: !!user.password, // Indicates if user can change password
      preference: preference ? {
        timezone: preference.timezone,
        language: preference.language,
        emailNotifications: preference.emailNotifications,
        productUpdates: preference.productUpdates,
        meetingReminders: preference.meetingReminders,
        weeklyDigest: preference.weeklyDigest,
      } : null,
    }

    // Role-specific data
    let roleSpecificData = {}

    if (user.role === 'learner') {
      // Get learner-specific stats
      const [enrollments, submissions, assessmentAttempts, certificates, attendanceRecords] = await Promise.all([
        prisma.cohortLearner.findMany({
          where: { learnerId: userId },
          include: {
            cohort: {
              include: {
                course: { select: { id: true, title: true } },
              },
            },
          },
        }),
        prisma.submission.findMany({
          where: { learnerId: userId },
        }),
        prisma.assessmentAttempt.findMany({
          where: { learnerId: userId, status: { in: ['submitted', 'graded'] } },
        }),
        prisma.certificate.findMany({
          where: { learnerId: userId, status: 'issued' },
        }),
        prisma.attendanceRecord.findMany({
          where: { learnerId: userId },
        }),
      ])

      const totalCourses = enrollments.length
      const completedCourses = enrollments.filter(e => e.completedAt !== null).length
      const avgProgress = enrollments.length > 0
        ? Math.round(enrollments.reduce((sum, e) => sum + e.progress, 0) / enrollments.length)
        : 0
      const avgScore = enrollments.length > 0
        ? Math.round(enrollments.reduce((sum, e) => sum + e.score, 0) / enrollments.length)
        : 0

      const totalAssignments = submissions.length
      const gradedAssignments = submissions.filter(s => s.status === 'graded').length
      const avgAssignmentScore = gradedAssignments > 0
        ? Math.round(submissions.filter(s => s.score !== null).reduce((sum, s) => sum + (s.score || 0), 0) / gradedAssignments)
        : 0

      const totalAssessments = assessmentAttempts.length
      const passedAssessments = assessmentAttempts.filter(a => a.passed).length
      const avgAssessmentScore = totalAssessments > 0
        ? Math.round(assessmentAttempts.reduce((sum, a) => sum + (a.percentage || 0), 0) / totalAssessments)
        : 0

      roleSpecificData = {
        stats: {
          totalCourses,
          completedCourses,
          inProgressCourses: totalCourses - completedCourses,
          avgProgress,
          avgScore,
          totalAssignments,
          gradedAssignments,
          avgAssignmentScore,
          totalAssessments,
          passedAssessments,
          avgAssessmentScore,
          certificatesEarned: certificates.length,
          sessionsAttended: attendanceRecords.length,
        },
        recentActivity: {
          lastCourseAccessed: enrollments[0]?.cohort.course.title || null,
          lastSubmission: submissions[0]?.submittedAt || null,
          lastAssessment: assessmentAttempts[0]?.submittedAt || null,
        },
      }
    } else if (user.role === 'mentor') {
      // Get mentor-specific stats
      const cohorts = await prisma.cohort.findMany({
        where: { mentorId: userId },
        include: {
          course: { select: { id: true, title: true } },
          learners: {
            select: {
              progress: true,
              score: true,
              status: true,
              completedAt: true,
            },
          },
          _count: {
            select: { learners: true, assignments: true, liveSessions: true },
          },
        },
      })

      const totalCohorts = cohorts.length
      const activeCohorts = cohorts.filter(c => c.status === 'active').length
      const completedCohorts = cohorts.filter(c => c.status === 'completed').length
      const totalLearners = cohorts.reduce((sum, c) => sum + c._count.learners, 0)

      const allLearners = cohorts.flatMap(c => c.learners)
      const avgLearnerProgress = allLearners.length > 0
        ? Math.round(allLearners.reduce((sum, l) => sum + l.progress, 0) / allLearners.length)
        : 0
      const avgLearnerScore = allLearners.length > 0
        ? Math.round(allLearners.reduce((sum, l) => sum + l.score, 0) / allLearners.length)
        : 0
      const atRiskLearners = allLearners.filter(l => l.status === 'at_risk').length
      const completedLearners = allLearners.filter(l => l.completedAt !== null).length
      const completionRate = totalLearners > 0
        ? Math.round((completedLearners / totalLearners) * 100)
        : 0

      // Get pending submissions
      const pendingSubmissions = await prisma.submission.count({
        where: {
          status: 'pending_review',
          assignment: {
            cohort: { mentorId: userId },
          },
        },
      })

      roleSpecificData = {
        stats: {
          totalCohorts,
          activeCohorts,
          completedCohorts,
          totalLearners,
          avgLearnerProgress,
          avgLearnerScore,
          atRiskLearners,
          completionRate,
          pendingSubmissions,
          totalAssignmentsCreated: cohorts.reduce((sum, c) => sum + c._count.assignments, 0),
          totalSessionsConducted: cohorts.reduce((sum, c) => sum + c._count.liveSessions, 0),
        },
        cohortSummary: cohorts.map(c => ({
          id: c.id,
          name: c.name,
          courseName: c.course.title,
          status: c.status,
          learnerCount: c._count.learners,
          avgProgress: c.avgProgress,
        })),
      }
    } else if (user.role === 'admin') {
      // Get admin-specific stats
      const organizationId = user.organizationId ?? undefined

      const [userCounts, courseCounts, cohortCounts, recentUsers] = await Promise.all([
        prisma.user.groupBy({
          by: ['role'],
          where: { organizationId },
          _count: { id: true },
        }),
        prisma.course.groupBy({
          by: ['status'],
          where: { organizationId },
          _count: { id: true },
        }),
        prisma.cohort.groupBy({
          by: ['status'],
          where: { organizationId },
          _count: { id: true },
        }),
        prisma.user.findMany({
          where: { organizationId },
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: { id: true, name: true, email: true, role: true, createdAt: true },
        }),
      ])

      const usersByRole = userCounts.reduce((acc, item) => {
        acc[item.role] = (item._count as { id: number }).id
        return acc
      }, {} as Record<string, number>)

      const coursesByStatus = courseCounts.reduce((acc, item) => {
        acc[item.status] = (item._count as { id: number }).id
        return acc
      }, {} as Record<string, number>)

      const cohortsByStatus = cohortCounts.reduce((acc, item) => {
        acc[item.status] = (item._count as { id: number }).id
        return acc
      }, {} as Record<string, number>)

      roleSpecificData = {
        stats: {
          totalUsers: Object.values(usersByRole).reduce((a, b) => a + b, 0),
          totalLearners: usersByRole.learner || 0,
          totalMentors: usersByRole.mentor || 0,
          totalAdmins: usersByRole.admin || 0,
          totalCourses: Object.values(coursesByStatus).reduce((a, b) => a + b, 0),
          activeCourses: coursesByStatus.active || 0,
          draftCourses: coursesByStatus.draft || 0,
          totalCohorts: Object.values(cohortsByStatus).reduce((a, b) => a + b, 0),
          activeCohorts: cohortsByStatus.active || 0,
          completedCohorts: cohortsByStatus.completed || 0,
        },
        recentUsers,
      }
    }

    return successResponse({
      ...baseProfile,
      ...roleSpecificData,
    })
  })
}

// PATCH /api/profile - Update user profile
export async function PATCH(request: Request) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id
    const body = await request.json()

    const { name, avatarUrl, phone, bio, currentPassword, newPassword, organization } = body

    // Handle password change
    if (newPassword) {
      if (!currentPassword) {
        return errorResponse('Current password is required', 400)
      }

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { password: true },
      })

      if (!user?.password) {
        return errorResponse('Cannot change password for OAuth users', 400)
      }

      const isValidPassword = await bcrypt.compare(currentPassword, user.password)
      if (!isValidPassword) {
        return errorResponse('Current password is incorrect', 400)
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10)
      await prisma.user.update({
        where: { id: userId },
        data: { password: hashedPassword },
      })

      return successResponse({ message: 'Password updated successfully' })
    }

    // Handle organization update (admin only)
    if (organization && session.user.role === 'admin') {
      const orgId = session.user.organizationId
      if (!orgId) {
        return errorResponse('No organization associated', 400)
      }

      await prisma.organization.update({
        where: { id: orgId },
        data: {
          ...(organization.name && { name: organization.name }),
          ...(organization.description !== undefined && { description: organization.description }),
          ...(organization.website !== undefined && { website: organization.website }),
          ...(organization.address !== undefined && { address: organization.address }),
          ...(organization.phone !== undefined && { phone: organization.phone }),
          ...(organization.email !== undefined && { email: organization.email }),
          ...(organization.logoUrl !== undefined && { logoUrl: organization.logoUrl }),
          ...(organization.primaryColor && { primaryColor: organization.primaryColor }),
          ...(organization.secondaryColor && { secondaryColor: organization.secondaryColor }),
        },
      })

      const updatedOrg = await prisma.organization.findUnique({
        where: { id: orgId },
        select: {
          id: true,
          name: true,
          slug: true,
          logoUrl: true,
          description: true,
          website: true,
          address: true,
          phone: true,
          email: true,
          primaryColor: true,
          secondaryColor: true,
        },
      })

      return successResponse({ organization: updatedOrg })
    }

    // Role-based field permission enforcement
    const role = session.user.role
    const canEditNameBio = role === 'admin' || role === 'super_admin'
    const canEditEmail = role === 'admin' || role === 'super_admin'
    const canEditPhone = role !== 'mentor'

    if (role === 'mentor' && (name || phone !== undefined || bio !== undefined || body.email)) {
      return errorResponse('You are not allowed to edit profile fields', 403)
    }

    // Build update data respecting role permissions
    const updateData: Record<string, unknown> = {}

    if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl
    if (canEditNameBio && name) updateData.name = name
    if (canEditNameBio && bio !== undefined) updateData.bio = bio
    if (canEditPhone && phone !== undefined) updateData.phone = phone

    if (canEditEmail && body.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(body.email)) {
        return errorResponse('Invalid email format', 400)
      }
      const existing = await prisma.user.findFirst({
        where: { email: body.email, NOT: { id: userId } },
      })
      if (existing) {
        return errorResponse('A user with this email already exists', 400)
      }
      updateData.email = body.email
    }

    if (Object.keys(updateData).length === 0) {
      return errorResponse('No updatable fields provided', 400)
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        phone: true,
        bio: true,
        role: true,
      },
    })

    return successResponse(updatedUser)
  })
}
