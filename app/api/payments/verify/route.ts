import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
    successResponse,
    errorResponse,
    notFoundResponse,
    requireRole,
    requireOrganization,
    withApiHandler,
} from '@/app/lib/api-utils'
import { verifyPaymentSignature } from '@/app/lib/razorpay'

// POST /api/payments/verify — Verify Razorpay payment and activate subscription
export async function POST(request: NextRequest) {
    return withApiHandler(async () => {
        await requireRole(['admin'])
        const session = await requireOrganization()

        const body = await request.json()
        const {
            razorpay_payment_id,
            razorpay_order_id,
            razorpay_signature,
        } = body

        if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
            return errorResponse('Payment verification data is incomplete')
        }

        // Only a payment of the caller's own organization
        const payment = await prisma.payment.findFirst({
            where: {
                razorpayOrderId: razorpay_order_id,
                subscription: { organizationId: session.user.organizationId! },
            },
            include: { subscription: { include: { plan: true } } },
        })
        if (!payment) return notFoundResponse('Payment')

        const success = {
            success: true,
            message: 'Payment verified and subscription activated',
            paymentId: razorpay_payment_id,
        }

        // Verify signature
        const isValid = verifyPaymentSignature({
            orderId: razorpay_order_id,
            paymentId: razorpay_payment_id,
            signature: razorpay_signature,
        })

        if (!isValid) {
            // Update payment as failed
            await prisma.payment.updateMany({
                where: { id: payment.id, status: 'created' },
                data: {
                    status: 'failed',
                    failureReason: 'Invalid payment signature',
                },
            })
            return errorResponse('Payment verification failed', 400)
        }

        // Claim the payment once: sending the same proof again must not extend the period
        const claimed = await prisma.payment.updateMany({
            where: { id: payment.id, status: { not: 'captured' } },
            data: {
                status: 'captured',
                razorpayPaymentId: razorpay_payment_id,
                razorpaySignature: razorpay_signature,
                paidAt: new Date(),
            },
        })

        if (claimed.count === 0) return successResponse(success)

        // Activate subscription
        const now = new Date()
        const periodEnd = new Date(now)
        if (payment.subscription.plan.interval === 'monthly') {
            periodEnd.setMonth(periodEnd.getMonth() + 1)
        } else {
            periodEnd.setFullYear(periodEnd.getFullYear() + 1)
        }

        await prisma.subscription.update({
            where: { id: payment.subscriptionId },
            data: {
                status: 'active',
                currentPeriodStart: now,
                currentPeriodEnd: periodEnd,
            },
        })

        return successResponse(success)
    })
}
