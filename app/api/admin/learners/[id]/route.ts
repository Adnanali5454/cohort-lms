import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'
import { sessionInCohorts, HELD_SESSION_STATUSES } from '@/app/lib/attendance'

// GET /api/admin/learners/[id] - Get learner details with profile, enrollments, attendance, submissions
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId
    const isSuperAdmin = session.user.role === 'super_admin'
    const { id: learnerId } = await params

    const learner = await prisma.user.findUnique({
      where: { id: learnerId },
      include: {
        learnerProfile: true,
        enrollments: {
          include: {
            cohort: {
              include: {
                course: { select: { id: true, title: true } },
                mentor: { select: { id: true, name: true } },
                _count: { select: { liveSessions: true, assignments: true } },
              },
            },
          },
          orderBy: { enrolledAt: 'desc' },
        },
        submissions: {
          include: {
            assignment: {
              select: { id: true, title: true, maxScore: true, cohortId: true },
            },
          },
          orderBy: { submittedAt: 'desc' },
        },
        certificates: {
          orderBy: { createdAt: 'desc' },
        },
        assessmentAttempts: {
          include: {
            assessment: { select: { title: true, cohortId: true } },
          },
          orderBy: { startedAt: 'desc' },
        },
        learnerNotes: {
          include: {
            mentor: { select: { id: true, name: true } },
            cohort: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        placements: {
          orderBy: { placementDate: 'desc' },
        },
      },
    })

    if (!learner) {
      return errorResponse('Learner not found', 404)
    }

    if (!isSuperAdmin && learner.organizationId !== organizationId) {
      return errorResponse('Learner not found', 404)
    }

    if (learner.role !== 'learner') {
      return errorResponse('User is not a learner', 400)
    }

    // Fetch attendance records separately (no direct User relation)
    const attendanceRecords = await prisma.attendanceRecord.findMany({
      where: { learnerId },
      include: {
        session: {
          select: {
            id: true,
            title: true,
            cohortId: true,
            scheduledAt: true,
            duration: true,
            status: true,
          },
        },
      },
      orderBy: { joinedAt: 'desc' },
    })

    // Held sessions across enrolled cohorts — junction-aware (legacy cohortId
    // OR the SessionCohort junction) and held-only, matching the learner
    // dashboard and the cohort recompute. Counting cohortId-only undercounted
    // multi-cohort sessions and disagreed with the learner's own view.
    const cohortIds = learner.enrollments.map((e) => e.cohortId)
    const heldSessions = cohortIds.length > 0
      ? await prisma.liveSession.findMany({
          where: {
            status: { in: HELD_SESSION_STATUSES },
            ...sessionInCohorts(cohortIds),
          },
          select: {
            id: true,
            cohortId: true,
            sessionCohorts: { select: { cohortId: true } },
          },
        })
      : []
    const heldIds = new Set(heldSessions.map((s) => s.id))
    const totalSessions = heldSessions.length

    // Attended = distinct held sessions the learner has a record for (scope the
    // numerator to the held set so it can't exceed the denominator).
    const attendedSessionIds = new Set(
      attendanceRecords
        .filter((a) => heldIds.has(a.sessionId))
        .map((a) => a.sessionId)
    )
    const attendedCount = attendedSessionIds.size

    // Per-cohort held + attended (junction-aware), keyed by cohort id.
    const heldByCohort = new Map<string, Set<string>>()
    for (const s of heldSessions) {
      const cids = new Set<string>()
      if (s.cohortId) cids.add(s.cohortId)
      s.sessionCohorts.forEach((sc) => cids.add(sc.cohortId))
      for (const cid of cids) {
        if (!cohortIds.includes(cid)) continue
        if (!heldByCohort.has(cid)) heldByCohort.set(cid, new Set())
        heldByCohort.get(cid)!.add(s.id)
      }
    }
    const attendedByCohort = new Map<string, number>()
    for (const [cid, ids] of heldByCohort) {
      let cnt = 0
      ids.forEach((id) => { if (attendedSessionIds.has(id)) cnt++ })
      attendedByCohort.set(cid, cnt)
    }

    // Calculate stats
    const enrolledPrograms = learner.enrollments.length
    const overallProgress = enrolledPrograms > 0
      ? learner.enrollments.reduce((sum, e) => sum + e.progress, 0) / enrolledPrograms
      : 0
    const attendanceRate = totalSessions > 0
      ? (attendedCount / totalSessions) * 100
      : 0

    const gradedSubmissions = learner.submissions.filter((s) => s.status === 'graded' && s.score !== null)
    const avgAssignmentScore = gradedSubmissions.length > 0
      ? gradedSubmissions.reduce((sum, s) => {
          const maxScore = s.assignment.maxScore || 100
          return sum + ((s.score! / maxScore) * 100)
        }, 0) / gradedSubmissions.length
      : 0

    const certificatesEarned = learner.certificates.filter((c) => c.status === 'issued').length
    const isAtRisk = learner.enrollments.some((e) => e.status === 'at_risk')

    // Note flags
    const noteFlags = {
      at_risk: learner.learnerNotes.filter((n) => n.flagType === 'at_risk').length,
      needs_support: learner.learnerNotes.filter((n) => n.flagType === 'needs_support').length,
      excellent: learner.learnerNotes.filter((n) => n.flagType === 'excellent').length,
    }

    const profile = learner.learnerProfile

    return successResponse({
      id: learner.id,
      name: learner.name,
      email: learner.email,
      phone: learner.phone,
      avatarUrl: learner.avatarUrl,
      bio: learner.bio,
      createdAt: learner.createdAt,
      lastLogin: learner.lastLogin,
      status: learner.status,
      profile: profile
        ? {
            id: profile.id,
            mobile: profile.mobile,
            alternatePhone: profile.alternatePhone,
            dateOfBirth: profile.dateOfBirth,
            gender: profile.gender,
            bloodGroup: profile.bloodGroup,
            address: profile.address,
            city: profile.city,
            state: profile.state,
            pincode: profile.pincode,
            country: profile.country,
            emergencyContactName: profile.emergencyContactName,
            emergencyContactPhone: profile.emergencyContactPhone,
            emergencyContactRelation: profile.emergencyContactRelation,
            highestQualification: profile.highestQualification,
            fieldOfStudy: profile.fieldOfStudy,
            university: profile.university,
            graduationYear: profile.graduationYear,
            otherCertifications: profile.otherCertifications,
            currentEmployer: profile.currentEmployer,
            currentDesignation: profile.currentDesignation,
            totalExperience: profile.totalExperience,
            careerSwitches: profile.careerSwitches,
            industryDomain: profile.industryDomain,
            portfolioUrl: profile.portfolioUrl,
            linkedinUrl: profile.linkedinUrl,
            githubUrl: profile.githubUrl,
            resumeUrl: profile.resumeUrl,
            skills: profile.skills,
            learningGoals: profile.learningGoals,
            preferredLearningStyle: profile.preferredLearningStyle,
            adminNotes: profile.adminNotes,
          }
        : null,
      stats: {
        enrolledPrograms,
        overallProgress: Math.round(overallProgress * 10) / 10,
        attendanceRate: Math.round(attendanceRate * 10) / 10,
        avgAssignmentScore: Math.round(avgAssignmentScore * 10) / 10,
        certificatesEarned,
        isAtRisk,
      },
      noteFlags,
      enrollments: learner.enrollments.map((e) => ({
        id: e.id,
        cohortId: e.cohortId,
        cohortName: e.cohort.name,
        courseId: e.cohort.course.id,
        courseName: e.cohort.course.title,
        mentorName: e.cohort.mentor?.name || 'Unassigned',
        progress: e.progress,
        score: e.score,
        status: e.status,
        enrolledAt: e.enrolledAt,
        completedAt: e.completedAt,
        sessionCount: e.cohort._count.liveSessions,
        // Junction-aware held-session totals for this cohort + how many the
        // learner attended (drives the per-cohort attendance bar).
        heldSessions: heldByCohort.get(e.cohortId)?.size ?? 0,
        attendedSessions: attendedByCohort.get(e.cohortId) ?? 0,
        assignmentCount: e.cohort._count.assignments,
        totalFeesPaid: e.totalFeesPaid,
        isFeesFullyPaid: e.isFeesFullyPaid,
      })),
      submissions: learner.submissions.map((s) => ({
        id: s.id,
        assignmentId: s.assignmentId,
        assignmentTitle: s.assignment.title,
        maxScore: s.assignment.maxScore,
        submittedAt: s.submittedAt,
        status: s.status,
        score: s.score,
        feedback: s.feedback,
        fileUrl: s.fileUrl,
      })),
      certificates: learner.certificates.map((c) => ({
        id: c.id,
        certificateNumber: c.certificateNumber,
        status: c.status,
        issuedAt: c.issuedAt,
        finalScore: c.finalScore,
      })),
      attendance: attendanceRecords.map((a) => ({
        id: a.id,
        sessionId: a.sessionId,
        sessionTitle: a.session.title,
        cohortId: a.session.cohortId,
        scheduledAt: a.session.scheduledAt,
        joinedAt: a.joinedAt,
        leftAt: a.leftAt,
        duration: a.duration,
        sessionDuration: a.session.duration,
      })),
      mentorNotes: learner.learnerNotes.map((n) => ({
        id: n.id,
        mentorName: n.mentor.name,
        cohortName: n.cohort.name,
        content: n.content,
        flagType: n.flagType,
        createdAt: n.createdAt,
      })),
      placements: learner.placements.map((p) => ({
        id: p.id,
        company: p.company,
        role: p.role,
        ctc: p.ctc,
        placementDate: p.placementDate,
        cohortName: p.cohortName,
      })),
      totalCompletedSessions: totalSessions,
      attendedCompletedSessions: attendedCount,
    })
  })
}

// PATCH /api/admin/learners/[id] - Update learner profile
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId
    const isSuperAdmin = session.user.role === 'super_admin'
    const { id: learnerId } = await params
    const body = await request.json()

    const learner = await prisma.user.findUnique({
      where: { id: learnerId },
      include: { learnerProfile: true },
    })

    if (!learner) {
      return errorResponse('Learner not found', 404)
    }

    if (!isSuperAdmin && learner.organizationId !== organizationId) {
      return errorResponse('Learner not found', 404)
    }

    const {
      name,
      phone,
      bio,
      mobile,
      alternatePhone,
      dateOfBirth,
      gender,
      bloodGroup,
      address,
      city,
      state,
      pincode,
      country,
      emergencyContactName,
      emergencyContactPhone,
      emergencyContactRelation,
      highestQualification,
      fieldOfStudy,
      university,
      graduationYear,
      otherCertifications,
      currentEmployer,
      currentDesignation,
      totalExperience,
      careerSwitches,
      industryDomain,
      portfolioUrl,
      linkedinUrl,
      githubUrl,
      resumeUrl,
      skills,
      learningGoals,
      preferredLearningStyle,
      adminNotes,
    } = body

    // Update user fields
    if (name || phone !== undefined || bio !== undefined) {
      await prisma.user.update({
        where: { id: learnerId },
        data: {
          ...(name && { name }),
          ...(phone !== undefined && { phone }),
          ...(bio !== undefined && { bio }),
        },
      })
    }

    // Build profile update data
    const profileData: Record<string, unknown> = {}

    const addIfDefined = (key: string, value: unknown, transform?: (v: unknown) => unknown) => {
      if (value !== undefined) {
        profileData[key] = transform ? transform(value) : value
      }
    }

    addIfDefined('mobile', mobile)
    addIfDefined('alternatePhone', alternatePhone)
    addIfDefined('dateOfBirth', dateOfBirth, (v) => v ? new Date(String(v)) : null)
    addIfDefined('gender', gender)
    addIfDefined('bloodGroup', bloodGroup)
    addIfDefined('address', address)
    addIfDefined('city', city)
    addIfDefined('state', state)
    addIfDefined('pincode', pincode)
    addIfDefined('country', country)
    addIfDefined('emergencyContactName', emergencyContactName)
    addIfDefined('emergencyContactPhone', emergencyContactPhone)
    addIfDefined('emergencyContactRelation', emergencyContactRelation)
    addIfDefined('highestQualification', highestQualification)
    addIfDefined('fieldOfStudy', fieldOfStudy)
    addIfDefined('university', university)
    addIfDefined('graduationYear', graduationYear, (v) => v ? parseInt(String(v)) : null)
    addIfDefined('otherCertifications', otherCertifications)
    addIfDefined('currentEmployer', currentEmployer)
    addIfDefined('currentDesignation', currentDesignation)
    addIfDefined('totalExperience', totalExperience, (v) => v ? parseFloat(String(v)) : null)
    addIfDefined('careerSwitches', careerSwitches)
    addIfDefined('industryDomain', industryDomain)
    addIfDefined('portfolioUrl', portfolioUrl)
    addIfDefined('linkedinUrl', linkedinUrl)
    addIfDefined('githubUrl', githubUrl)
    addIfDefined('resumeUrl', resumeUrl)
    addIfDefined('skills', skills)
    addIfDefined('learningGoals', learningGoals)
    addIfDefined('preferredLearningStyle', preferredLearningStyle)
    addIfDefined('adminNotes', adminNotes)

    if (Object.keys(profileData).length > 0) {
      if (learner.learnerProfile) {
        await prisma.learnerProfile.update({
          where: { id: learner.learnerProfile.id },
          data: profileData,
        })
      } else {
        await prisma.learnerProfile.create({
          data: {
            userId: learnerId,
            ...profileData,
          },
        })
      }
    }

    await logAudit({
      userId: session.user.id,
      organizationId: organizationId || learner.organizationId || undefined,
      action: AUDIT_ACTIONS.USER_UPDATED,
      entityType: ENTITY_TYPES.USER,
      entityId: learnerId,
      description: `Updated learner profile: ${learner.name}`,
    })

    return successResponse({ message: 'Learner profile updated successfully' })
  })
}

// DELETE /api/admin/learners/[id] - Permanently delete a learner
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId
    const isSuperAdmin = session.user.role === 'super_admin'
    const { id: learnerId } = await params

    const learner = await prisma.user.findUnique({
      where: { id: learnerId },
      include: {
        enrollments: true,
      },
    })

    if (!learner) {
      return errorResponse('Learner not found', 404)
    }

    if (!isSuperAdmin && learner.organizationId !== organizationId) {
      return errorResponse('Learner not found', 404)
    }

    if (learner.role !== 'learner') {
      return errorResponse('User is not a learner', 400)
    }

    // Block deletion if active (uncompleted) enrollments exist
    const activeEnrollments = learner.enrollments.filter((e) => !e.completedAt)
    if (activeEnrollments.length > 0) {
      return errorResponse(
        `Cannot delete learner with ${activeEnrollments.length} active enrollment(s). Please complete or remove them first.`,
        400
      )
    }

    const learnerName = learner.name
    const learnerEmail = learner.email

    // Delete user (cascades to profile, submissions, attendance, etc.)
    await prisma.user.delete({
      where: { id: learnerId },
    })

    await logAudit({
      userId: session.user.id,
      organizationId: organizationId || learner.organizationId || undefined,
      action: 'USER_DELETED',
      entityType: ENTITY_TYPES.USER,
      entityId: learnerId,
      description: `Permanently deleted learner: ${learnerName} (${learnerEmail})`,
      metadata: {
        deletedLearner: {
          name: learnerName,
          email: learnerEmail,
        },
      },
    })

    return successResponse({ message: 'Learner deleted successfully' })
  })
}
