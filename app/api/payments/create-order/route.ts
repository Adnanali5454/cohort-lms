import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
    successResponse,
    errorResponse,
    requireRole,
    requireOrganization,
    withApiHandler,
} from '@/app/lib/api-utils'
import { createOrder, getPublicKey, isConfigured } from '@/app/lib/razorpay'

// POST /api/payments/create-order — Create a Razorpay order for plan purchase
export async function POST(request: NextRequest) {
    return withApiHandler(async () => {
        const session = await requireRole(['admin'])

        if (!isConfigured()) {
            return errorResponse('Payment gateway is not configured', 503)
        }

        const body = await request.json()
        const { planId } = body

        if (!planId) {
            return errorResponse('planId is required')
        }

        // Fetch the plan
        const plan = await prisma.subscriptionPlan.findUnique({
            where: { id: planId },
        })

        if (!plan || !plan.isActive) {
            return errorResponse('Plan not found or inactive')
        }

        const organizationId = session.user.organizationId
        if (!organizationId) {
            return errorResponse('No organization associated')
        }

        // Create or get existing subscription record
        let subscription = await prisma.subscription.findUnique({
            where: { organizationId },
        })

        if (!subscription) {
            subscription = await prisma.subscription.create({
                data: {
                    organizationId,
                    planId,
                    status: 'trialing',
                },
            })
        }

        // Amount in paise (Razorpay expects smallest currency unit)
        const amountInPaise = Math.round(plan.price * 100)

        // Create Razorpay order
        const order = await createOrder({
            amount: amountInPaise,
            currency: plan.currency,
            receipt: `sub_${subscription.id}_${Date.now()}`,
            notes: {
                organizationId,
                planId,
                subscriptionId: subscription.id,
            },
        })

        // Create payment record
        await prisma.payment.create({
            data: {
                subscriptionId: subscription.id,
                amount: amountInPaise,
                currency: plan.currency,
                status: 'created',
                razorpayOrderId: order.id,
                description: `${plan.name} Plan - ${plan.interval === 'monthly' ? 'Monthly' : 'Yearly'}`,
            },
        })

        return successResponse({
            orderId: order.id,
            amount: amountInPaise,
            currency: plan.currency,
            keyId: getPublicKey(),
            subscriptionId: subscription.id,
            planName: plan.name,
        })
    })
}
