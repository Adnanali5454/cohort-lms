import bcrypt from 'bcryptjs'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'
import { bulkNotify, NOTIFICATION_TYPES } from '@/app/lib/notifications'
import { sendWelcomeEmail } from '@/app/lib/email'

interface ImportLearner {
  email: string
  name: string
  phone?: string
  password?: string
  cohortId?: string
  totalFeesPaid?: number | null
  isFeesFullyPaid?: boolean
  rowNumber?: number
}

interface ImportResult {
  success: boolean
  email: string
  name: string
  error?: string
  learnerId?: string
  generatedPassword?: string
  rowNumber?: number
}

// POST /api/admin/learners/import - Bulk import learners from Excel/CSV
export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const body = await request.json()

    const { learners, cohortId } = body as {
      learners: ImportLearner[]
      cohortId?: string
      sendWelcomeEmail?: boolean
    }

    if (!learners || !Array.isArray(learners) || learners.length === 0) {
      return errorResponse('Learners array is required and cannot be empty')
    }

    if (learners.length > 500) {
      return errorResponse('Maximum 500 learners can be imported at once')
    }

    // Collect all unique cohort IDs referenced (global + per-learner)
    const allCohortIds = new Set<string>()
    if (cohortId) allCohortIds.add(cohortId)
    learners.forEach((l) => { if (l.cohortId) allCohortIds.add(l.cohortId) })

    // Validate all referenced cohorts upfront
    const cohortMap = new Map<string, { id: string; name: string; courseId: string; organizationId: string; course: { id: string; title: string } }>()
    if (allCohortIds.size > 0) {
      const validCohorts = await prisma.cohort.findMany({
        where: { id: { in: [...allCohortIds] } },
        include: { course: { select: { id: true, title: true } } },
      })
      validCohorts.forEach((c) => cohortMap.set(c.id, c))

      // Validate global cohort belongs to org
      if (cohortId && (!cohortMap.has(cohortId) || cohortMap.get(cohortId)!.organizationId !== organizationId)) {
        return errorResponse('Invalid cohort')
      }
      // Silently drop per-learner cohorts that don't belong to the org (will fall back to global)
    }

    // Keep backward-compat reference for summary
    const cohort = cohortId ? cohortMap.get(cohortId) ?? null : null

    // Fetch organization name once for welcome emails
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { name: true },
    })
    const organizationName = organization?.name || 'Your Organization'
    const loginUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/login`

    // Batch-fetch existing emails for duplicate detection
    const emails = learners.map((l) => l.email?.toLowerCase().trim()).filter(Boolean)
    const existingUsers = await prisma.user.findMany({
      where: { email: { in: emails } },
      select: { email: true },
    })
    const existingEmails = new Set(existingUsers.map((u) => u.email.toLowerCase()))

    // Batch-fetch existing phones for duplicate detection
    const phonesToCheck = learners
      .map((l) => l.phone?.trim())
      .filter((p): p is string => !!p)
    const existingPhoneUsers = phonesToCheck.length > 0
      ? await prisma.user.findMany({
          where: { phone: { in: phonesToCheck } },
          select: { phone: true },
        })
      : []
    const existingPhones = new Set(existingPhoneUsers.map((u) => u.phone!))
    const importedPhones = new Set<string>() // track phones used within this batch

    const results: ImportResult[] = []
    // Track per-learner cohort assignment and fee data for enrollment
    const createdLearners: { id: string; cohortId: string | null; totalFeesPaid?: number | null; isFeesFullyPaid?: boolean }[] = []

    // Process each learner
    for (const learner of learners) {
      const email = learner.email?.toLowerCase().trim()
      const name = learner.name?.trim()
      const rowNumber = learner.rowNumber

      // Validate required fields
      if (!email && !name) {
        results.push({ success: false, email: 'N/A', name: 'N/A', error: 'Missing required fields: Name and Email', rowNumber })
        continue
      }
      if (!email) {
        results.push({ success: false, email: 'N/A', name: name || 'N/A', error: 'Missing required field: Email', rowNumber })
        continue
      }
      if (!name) {
        results.push({ success: false, email, name: 'N/A', error: 'Missing required field: Name', rowNumber })
        continue
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(email)) {
        results.push({ success: false, email, name, error: 'Invalid email format', rowNumber })
        continue
      }

      // Check email duplicate (existing in DB or already imported in this batch)
      if (existingEmails.has(email)) {
        results.push({ success: false, email, name, error: 'Duplicate email: user already exists', rowNumber })
        continue
      }

      // Check phone duplicate
      const phone = learner.phone?.trim() || null
      if (phone) {
        if (existingPhones.has(phone) || importedPhones.has(phone)) {
          results.push({ success: false, email, name, error: 'Duplicate phone: user with this number already exists', rowNumber })
          continue
        }
      }

      // Validate fee fields
      if (learner.totalFeesPaid !== undefined && learner.totalFeesPaid !== null && Number(learner.totalFeesPaid) < 0) {
        results.push({ success: false, email, name, error: 'Total fees paid cannot be negative', rowNumber })
        continue
      }

      // Resolve effective cohort: per-learner > global fallback
      const effectiveCohortId = (learner.cohortId && cohortMap.has(learner.cohortId) && cohortMap.get(learner.cohortId)!.organizationId === organizationId)
        ? learner.cohortId
        : cohortId || null

      try {
        // Use provided password or auto-generate one
        const providedPassword = learner.password?.trim()
        const plainPassword = providedPassword || (Math.random().toString(36).slice(-8) + 'A1!')
        const hashedPassword = await bcrypt.hash(plainPassword, 10)

        // Create learner
        const newLearner = await prisma.user.create({
          data: {
            email,
            name,
            phone: phone || null,
            password: hashedPassword,
            role: 'learner',
            organizationId,
            status: 'active',
          },
        })

        existingEmails.add(email) // Prevent email duplicates within the same batch
        if (phone) importedPhones.add(phone) // Prevent phone duplicates within the same batch
        createdLearners.push({
          id: newLearner.id,
          cohortId: effectiveCohortId,
          totalFeesPaid: learner.totalFeesPaid,
          isFeesFullyPaid: learner.isFeesFullyPaid,
        })

        // Send welcome email (non-blocking — failure does not abort import)
        sendWelcomeEmail({
          name,
          email,
          password: plainPassword,
          role: 'learner',
          organizationName,
          loginUrl,
        }).catch((emailError) => {
          console.error(`Failed to send welcome email to ${email}:`, emailError)
        })

        results.push({
          success: true,
          email,
          name,
          learnerId: newLearner.id,
          generatedPassword: providedPassword ? undefined : plainPassword,
          rowNumber,
        })
      } catch (error) {
        results.push({ success: false, email, name, error: 'Failed to create user', rowNumber })
      }
    }

    // Group created learners by their cohort and enroll per cohort
    let enrolledCount = 0
    const byCohort = new Map<string, { id: string; totalFeesPaid?: number | null; isFeesFullyPaid?: boolean }[]>()
    for (const l of createdLearners) {
      if (l.cohortId) {
        if (!byCohort.has(l.cohortId)) byCohort.set(l.cohortId, [])
        byCohort.get(l.cohortId)!.push({ id: l.id, totalFeesPaid: l.totalFeesPaid, isFeesFullyPaid: l.isFeesFullyPaid })
      }
    }

    for (const [cId, learnerInfos] of byCohort) {
      const c = cohortMap.get(cId)
      if (!c) continue

      const learnerIds = learnerInfos.map((li) => li.id)

      await prisma.cohortLearner.createMany({
        data: learnerInfos.map((li) => ({
          cohortId: cId,
          learnerId: li.id,
          progress: 0,
          score: 0,
          status: 'on_track' as const,
          totalFeesPaid: li.totalFeesPaid ?? null,
          isFeesFullyPaid: li.isFeesFullyPaid ?? false,
        })),
      })

      await prisma.cohort.update({
        where: { id: cId },
        data: { learnerCount: { increment: learnerIds.length } },
      })

      await prisma.course.update({
        where: { id: c.courseId },
        data: { totalLearners: { increment: learnerIds.length } },
      })

      enrolledCount += learnerIds.length
    }

    const createdLearnerIds = createdLearners.map((l) => l.id)

    // Log audit
    if (createdLearnerIds.length > 0) {
      await logAudit({
        userId: session.user.id,
        organizationId,
        action: AUDIT_ACTIONS.USER_CREATED,
        entityType: ENTITY_TYPES.USER,
        description: `Bulk imported ${createdLearnerIds.length} learners${enrolledCount > 0 ? ` and enrolled ${enrolledCount} in cohort(s)` : ''}`,
        metadata: {
          importedCount: createdLearnerIds.length,
          failedCount: learners.length - createdLearnerIds.length,
          enrolledCount,
        },
      })
    }

    // Send welcome notifications
    if (createdLearnerIds.length > 0) {
      await bulkNotify({
        userIds: createdLearnerIds,
        type: NOTIFICATION_TYPES.WELCOME,
        title: 'Welcome to the Platform',
        message: 'Your account has been created. You can now access the learning platform.',
      })

      // Send enrollment notifications per cohort
      for (const [cId, learnerInfos] of byCohort) {
        const c = cohortMap.get(cId)
        if (!c) continue
        await bulkNotify({
          userIds: learnerInfos.map((li) => li.id),
          type: NOTIFICATION_TYPES.ENROLLMENT_CONFIRMED,
          title: 'Enrollment Confirmed',
          message: `You have been enrolled in "${c.name}" for the course "${c.course.title}".`,
          metadata: { cohortId: cId },
        })
      }
    }

    const successCount = results.filter((r) => r.success).length
    const failureCount = results.filter((r) => !r.success).length

    // Build cohort name summary string
    const enrolledCohortNames = [...byCohort.keys()]
      .map((cId) => cohortMap.get(cId)?.name)
      .filter(Boolean)
      .join(', ')

    return successResponse({
      summary: {
        total: learners.length,
        successful: successCount,
        failed: failureCount,
        enrolledInCohort: enrolledCount,
        cohortName: enrolledCohortNames || null,
      },
      results,
    })
  })
}
