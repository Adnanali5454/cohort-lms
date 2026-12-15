import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
  getPaginationParams,
  paginatedResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'

// GET /api/admin/mentors/[id]/payments - Get mentor payment history
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id: mentorId } = await params
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)
    const status = searchParams.get('status')

    // Verify mentor exists
    const mentor = await prisma.user.findUnique({
      where: { id: mentorId },
      include: { mentorProfile: true },
    })

    if (!mentor || mentor.organizationId !== organizationId) {
      return errorResponse('Mentor not found', 404)
    }

    if (!mentor.mentorProfile) {
      return successResponse(paginatedResponse([], 0, page, limit))
    }

    const where = {
      mentorProfileId: mentor.mentorProfile.id,
      ...(status && { status }),
    }

    const [payments, total] = await Promise.all([
      prisma.mentorPayment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { periodStart: 'desc' },
      }),
      prisma.mentorPayment.count({ where }),
    ])

    // Calculate summary
    const allPayments = await prisma.mentorPayment.findMany({
      where: { mentorProfileId: mentor.mentorProfile.id },
    })

    const summary = {
      totalPaid: allPayments
        .filter((p) => p.status === 'paid')
        .reduce((sum, p) => sum + p.amount, 0),
      pendingAmount: allPayments
        .filter((p) => p.status === 'pending')
        .reduce((sum, p) => sum + p.amount, 0),
      totalPayments: allPayments.length,
      paidCount: allPayments.filter((p) => p.status === 'paid').length,
      pendingCount: allPayments.filter((p) => p.status === 'pending').length,
    }

    return successResponse({
      payments: paginatedResponse(payments, total, page, limit),
      summary,
    })
  })
}

// POST /api/admin/mentors/[id]/payments - Add a new payment record
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id: mentorId } = await params
    const body = await request.json()

    const {
      amount,
      periodStart,
      periodEnd,
      classesCovered,
      hoursCovered,
      status,
      notes,
    } = body

    if (!amount || !periodStart || !periodEnd) {
      return errorResponse('Amount, period start, and period end are required')
    }

    // Verify mentor exists
    const mentor = await prisma.user.findUnique({
      where: { id: mentorId },
      include: { mentorProfile: true },
    })

    if (!mentor || mentor.organizationId !== organizationId) {
      return errorResponse('Mentor not found', 404)
    }

    // Create mentor profile if it doesn't exist
    let mentorProfileId = mentor.mentorProfile?.id
    if (!mentorProfileId) {
      const newProfile = await prisma.mentorProfile.create({
        data: { userId: mentorId },
      })
      mentorProfileId = newProfile.id
    }

    const payment = await prisma.mentorPayment.create({
      data: {
        mentorProfileId,
        amount,
        periodStart: new Date(periodStart),
        periodEnd: new Date(periodEnd),
        classesCovered: classesCovered || null,
        hoursCovered: hoursCovered || null,
        status: status || 'pending',
        notes: notes || null,
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: 'PAYMENT_CREATED',
      entityType: 'MentorPayment',
      entityId: payment.id,
      description: `Created payment record of ₹${amount} for mentor ${mentor.name}`,
      metadata: { mentorId, amount, status: status || 'pending' },
    })

    return successResponse(payment, 201)
  })
}

// PATCH /api/admin/mentors/[id]/payments - Update payment status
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

    const { paymentId, status, transactionId, notes } = body

    if (!paymentId || !status) {
      return errorResponse('Payment ID and status are required')
    }

    // Verify mentor exists
    const mentor = await prisma.user.findUnique({
      where: { id: mentorId },
      include: { mentorProfile: true },
    })

    if (!mentor || mentor.organizationId !== organizationId) {
      return errorResponse('Mentor not found', 404)
    }

    // Verify payment belongs to this mentor
    const payment = await prisma.mentorPayment.findUnique({
      where: { id: paymentId },
    })

    if (!payment || payment.mentorProfileId !== mentor.mentorProfile?.id) {
      return errorResponse('Payment not found', 404)
    }

    const updatedPayment = await prisma.mentorPayment.update({
      where: { id: paymentId },
      data: {
        status,
        ...(status === 'paid' && { paidAt: new Date() }),
        ...(transactionId && { transactionId }),
        ...(notes !== undefined && { notes }),
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: 'PAYMENT_UPDATED',
      entityType: 'MentorPayment',
      entityId: paymentId,
      description: `Updated payment status to ${status} for mentor ${mentor.name}`,
      metadata: { mentorId, status, transactionId },
    })

    return successResponse(updatedPayment)
  })
}
