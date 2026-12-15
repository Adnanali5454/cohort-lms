import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'

// GET /api/admin/mentors/[id] - Get mentor details with extended profile
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id: mentorId } = await params

    const mentor = await prisma.user.findUnique({
      where: { id: mentorId },
      include: {
        mentorProfile: {
          include: {
            documents: {
              orderBy: { createdAt: 'desc' },
            },
            payments: {
              orderBy: { periodStart: 'desc' },
              take: 10,
            },
          },
        },
        mentorCohorts: {
          include: {
            course: { select: { id: true, title: true } },
            _count: { select: { learners: true, liveSessions: true } },
          },
        },
      },
    })

    if (!mentor || mentor.organizationId !== organizationId) {
      return errorResponse('Mentor not found', 404)
    }

    if (!['mentor', 'admin'].includes(mentor.role)) {
      return errorResponse('User is not a mentor', 400)
    }

    // Calculate stats
    const activeCohorts = mentor.mentorCohorts.filter((c) => c.status === 'active')
    const totalLearners = mentor.mentorCohorts.reduce(
      (sum, c) => sum + c._count.learners,
      0
    )
    const totalSessions = mentor.mentorCohorts.reduce(
      (sum, c) => sum + c._count.liveSessions,
      0
    )

    // Payment summary
    const payments = mentor.mentorProfile?.payments || []
    const totalPaid = payments
      .filter((p) => p.status === 'paid')
      .reduce((sum, p) => sum + p.amount, 0)
    const pendingPayments = payments
      .filter((p) => p.status === 'pending')
      .reduce((sum, p) => sum + p.amount, 0)

    const profile = mentor.mentorProfile

    return successResponse({
      id: mentor.id,
      name: mentor.name,
      email: mentor.email,
      phone: mentor.phone,
      avatarUrl: mentor.avatarUrl,
      bio: mentor.bio,
      createdAt: mentor.createdAt,
      lastLogin: mentor.lastLogin,
      status: mentor.status,
      // Extended profile - return ALL fields unmasked for admin editing
      profile: profile
        ? {
            id: profile.id,
            availability: profile.availabilityJson,
            // Professional
            expertise: profile.expertise,
            skills: profile.skills,
            yearsExperience: profile.yearsExperience,
            linkedinUrl: profile.linkedinUrl,
            websiteUrl: profile.websiteUrl,
            // Personal
            mobile: profile.mobile,
            alternatePhone: profile.alternatePhone,
            dateOfBirth: profile.dateOfBirth,
            gender: profile.gender,
            bloodGroup: profile.bloodGroup,
            // Address
            address: profile.address,
            city: profile.city,
            state: profile.state,
            pincode: profile.pincode,
            country: profile.country,
            // Emergency Contact
            emergencyContactName: profile.emergencyContactName,
            emergencyContactPhone: profile.emergencyContactPhone,
            emergencyContactRelation: profile.emergencyContactRelation,
            // Employment
            dateOfJoining: profile.dateOfJoining,
            contractStartDate: profile.contractStartDate,
            contractEndDate: profile.contractEndDate,
            employmentType: profile.employmentType,
            // Identity Documents - UNMASKED for admin
            photoUrl: profile.photoUrl,
            aadhaarNumber: profile.aadhaarNumber,
            panNumber: profile.panNumber,
            passportNumber: profile.passportNumber,
            voterId: profile.voterId,
            // Education
            highestQualification: profile.highestQualification,
            university: profile.university,
            graduationYear: profile.graduationYear,
            certifications: profile.certifications,
            // Previous Experience
            previousEmployer: profile.previousEmployer,
            previousDesignation: profile.previousDesignation,
            previousExperience: profile.previousExperience,
            // Compensation & Bank
            compensation: profile.compensation,
            compensationType: profile.compensationType,
            bankAccountName: profile.bankAccountName,
            bankAccountNumber: profile.bankAccountNumber,
            bankIfscCode: profile.bankIfscCode,
            bankName: profile.bankName,
            bankBranch: profile.bankBranch,
            upiId: profile.upiId,
            // Performance
            classesTaken: profile.classesTaken,
            totalHoursTaught: profile.totalHoursTaught,
            efficiencyScore: profile.efficiencyScore,
            // Notes
            adminNotes: profile.adminNotes,
          }
        : null,
      // Stats
      stats: {
        totalCohorts: mentor.mentorCohorts.length,
        activeCohorts: activeCohorts.length,
        totalLearners,
        totalSessions,
        totalPaid,
        pendingPayments,
      },
      // Cohorts
      cohorts: mentor.mentorCohorts.map((c) => ({
        id: c.id,
        name: c.name,
        status: c.status,
        courseName: c.course.title,
        learnerCount: c._count.learners,
        sessionCount: c._count.liveSessions,
        startDate: c.startDate,
        endDate: c.endDate,
      })),
      // Documents
      documents: mentor.mentorProfile?.documents || [],
      // Recent payments
      recentPayments: payments.slice(0, 5),
    })
  })
}

// PATCH /api/admin/mentors/[id] - Update mentor extended profile
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id: mentorId } = await params
    const body = await request.json()

    // Verify mentor exists
    const mentor = await prisma.user.findUnique({
      where: { id: mentorId },
      include: { mentorProfile: true },
    })

    if (!mentor || mentor.organizationId !== organizationId) {
      return errorResponse('Mentor not found', 404)
    }

    const {
      // Basic user fields
      name,
      phone,
      bio,
      // All profile fields
      expertise,
      skills,
      yearsExperience,
      linkedinUrl,
      websiteUrl,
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
      dateOfJoining,
      contractStartDate,
      contractEndDate,
      employmentType,
      photoUrl,
      aadhaarNumber,
      panNumber,
      passportNumber,
      voterId,
      highestQualification,
      university,
      graduationYear,
      certifications,
      previousEmployer,
      previousDesignation,
      previousExperience,
      compensation,
      compensationType,
      bankAccountName,
      bankAccountNumber,
      bankIfscCode,
      bankName,
      bankBranch,
      upiId,
      adminNotes,
    } = body

    // Update user fields
    if (name || phone !== undefined || bio !== undefined) {
      await prisma.user.update({
        where: { id: mentorId },
        data: {
          ...(name && { name }),
          ...(phone !== undefined && { phone }),
          ...(bio !== undefined && { bio }),
        },
      })
    }

    // Build profile update data
    const profileData: Record<string, unknown> = {}

    // Helper to add field if defined
    const addIfDefined = (key: string, value: unknown, transform?: (v: unknown) => unknown) => {
      if (value !== undefined) {
        profileData[key] = transform ? transform(value) : value
      }
    }

    addIfDefined('expertise', expertise)
    addIfDefined('skills', skills)
    addIfDefined('yearsExperience', yearsExperience, (v) => v ? parseInt(String(v)) : null)
    addIfDefined('linkedinUrl', linkedinUrl)
    addIfDefined('websiteUrl', websiteUrl)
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
    addIfDefined('dateOfJoining', dateOfJoining, (v) => v ? new Date(String(v)) : null)
    addIfDefined('contractStartDate', contractStartDate, (v) => v ? new Date(String(v)) : null)
    addIfDefined('contractEndDate', contractEndDate, (v) => v ? new Date(String(v)) : null)
    addIfDefined('employmentType', employmentType)
    addIfDefined('photoUrl', photoUrl)
    addIfDefined('aadhaarNumber', aadhaarNumber)
    addIfDefined('panNumber', panNumber)
    addIfDefined('passportNumber', passportNumber)
    addIfDefined('voterId', voterId)
    addIfDefined('highestQualification', highestQualification)
    addIfDefined('university', university)
    addIfDefined('graduationYear', graduationYear, (v) => v ? parseInt(String(v)) : null)
    addIfDefined('certifications', certifications)
    addIfDefined('previousEmployer', previousEmployer)
    addIfDefined('previousDesignation', previousDesignation)
    addIfDefined('previousExperience', previousExperience)
    addIfDefined('compensation', compensation, (v) => v ? parseFloat(String(v)) : null)
    addIfDefined('compensationType', compensationType)
    addIfDefined('bankAccountName', bankAccountName)
    addIfDefined('bankAccountNumber', bankAccountNumber)
    addIfDefined('bankIfscCode', bankIfscCode)
    addIfDefined('bankName', bankName)
    addIfDefined('bankBranch', bankBranch)
    addIfDefined('upiId', upiId)
    addIfDefined('adminNotes', adminNotes)

    if (Object.keys(profileData).length > 0) {
      if (mentor.mentorProfile) {
        await prisma.mentorProfile.update({
          where: { id: mentor.mentorProfile.id },
          data: profileData,
        })
      } else {
        await prisma.mentorProfile.create({
          data: {
            userId: mentorId,
            ...profileData,
          },
        })
      }
    }

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.USER_UPDATED,
      entityType: ENTITY_TYPES.USER,
      entityId: mentorId,
      description: `Updated mentor profile: ${mentor.name}`,
    })

    return successResponse({ message: 'Mentor profile updated successfully' })
  })
}

// DELETE /api/admin/mentors/[id] - Permanently delete a mentor
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id: mentorId } = await params

    // Verify mentor exists
    const mentor = await prisma.user.findUnique({
      where: { id: mentorId },
      include: {
        mentorCohorts: true,
        mentorProfile: {
          include: {
            documents: true,
            payments: true,
          },
        },
      },
    })

    if (!mentor || mentor.organizationId !== organizationId) {
      return errorResponse('Mentor not found', 404)
    }

    if (mentor.role !== 'mentor') {
      return errorResponse('User is not a mentor', 400)
    }

    // Check if mentor has active cohorts
    const activeCohorts = mentor.mentorCohorts.filter((c) => c.status === 'active')
    if (activeCohorts.length > 0) {
      return errorResponse(
        `Cannot delete mentor with ${activeCohorts.length} active cohort(s). Please reassign or complete them first.`,
        400
      )
    }

    // Check for pending payments
    const pendingPayments = mentor.mentorProfile?.payments.filter((p) => p.status === 'pending') || []
    if (pendingPayments.length > 0) {
      return errorResponse(
        `Cannot delete mentor with ${pendingPayments.length} pending payment(s). Please process or cancel them first.`,
        400
      )
    }

    // Store mentor info for audit before deletion
    const mentorName = mentor.name
    const mentorEmail = mentor.email

    // Delete mentor (cascade will handle profile, documents, payments)
    await prisma.user.delete({
      where: { id: mentorId },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: 'USER_DELETED',
      entityType: ENTITY_TYPES.USER,
      entityId: mentorId,
      description: `Permanently deleted mentor: ${mentorName} (${mentorEmail})`,
      metadata: {
        deletedMentor: {
          name: mentorName,
          email: mentorEmail,
        },
      },
    })

    return successResponse({ message: 'Mentor deleted successfully' })
  })
}
