import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
    successResponse,
    errorResponse,
    requireRole,
    withApiHandler,
} from '@/app/lib/api-utils'
import { verifyPaymentSignature } from '@/app/lib/razorpay'

// POST /api/payments/verify — Verify Razorpay payment and activate subscription
export async function POST(request: NextRequest) {
    return withApiHandler(async () => {
        await requireRole(['admin'])

        const body = await request.json()
        const {
            razorpay_payment_id,
            razorpay_order_id,
            razorpay_signature,
            subscriptionId,
        } = body

        if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
            return errorResponse('Payment verification data is incomplete')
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
                where: { razorpayOrderId: razorpay_order_id },
                data: {
                    status: 'failed',
                    failureReason: 'Invalid payment signature',
                },
            })
            return errorResponse('Payment verification failed', 400)
        }

        // Update payment record
        const payment = await prisma.payment.update({
            where: { razorpayOrderId: razorpay_order_id },
            data: {
                status: 'captured',
                razorpayPaymentId: razorpay_payment_id,
                razorpaySignature: razorpay_signature,
                paidAt: new Date(),
            },
        })

        // Activate subscription
        const now = new Date()
        const subscription = await prisma.subscription.findUnique({
            where: { id: subscriptionId || payment.subscriptionId },
            include: { plan: true },
        })

        if (subscription) {
            const periodEnd = new Date(now)
            if (subscription.plan.interval === 'monthly') {
                periodEnd.setMonth(periodEnd.getMonth() + 1)
            } else {
                periodEnd.setFullYear(periodEnd.getFullYear() + 1)
            }

            await prisma.subscription.update({
                where: { id: subscription.id },
                data: {
                    status: 'active',
                    currentPeriodStart: now,
                    currentPeriodEnd: periodEnd,
                },
            })
        }

        return successResponse({
            success: true,
            message: 'Payment verified and subscription activated',
            paymentId: razorpay_payment_id,
        })
    })
}
