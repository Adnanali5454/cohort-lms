import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
    successResponse,
    errorResponse,
    requireRole,
    requireOrganization,
    withApiHandler,
} from '@/app/lib/api-utils'

// GET /api/subscriptions - Get current subscription for the organization
export async function GET() {
    return withApiHandler(async () => {
        const session = await requireOrganization()
        const organizationId = session.user.organizationId

        if (!organizationId) {
            return errorResponse('No organization associated')
        }

        const subscription = await prisma.subscription.findUnique({
            where: { organizationId },
            include: {
                plan: true,
                payments: {
                    orderBy: { createdAt: 'desc' },
                    take: 10,
                },
            },
        })

        // Get usage counts
        const [learnerCount, courseCount, mentorCount] = await Promise.all([
            prisma.user.count({
                where: { organizationId, role: 'learner', status: 'active' },
            }),
            prisma.course.count({
                where: { organizationId },
            }),
            prisma.user.count({
                where: { organizationId, role: 'mentor', status: 'active' },
            }),
        ])

        return successResponse({
            subscription,
            usage: {
                learners: learnerCount,
                courses: courseCount,
                mentors: mentorCount,
            },
        })
    })
}

// POST /api/subscriptions - Create or update subscription
export async function POST(request: NextRequest) {
    return withApiHandler(async () => {
        const session = await requireRole(['admin'])
        const body = await request.json()
        const { planId } = body

        const organizationId = session.user.organizationId
        if (!organizationId) {
            return errorResponse('No organization associated')
        }

        if (!planId) {
            return errorResponse('planId is required')
        }

        const plan = await prisma.subscriptionPlan.findUnique({
            where: { id: planId },
        })

        if (!plan || !plan.isActive) {
            return errorResponse('Plan not found or inactive')
        }

        const subscription = await prisma.subscription.upsert({
            where: { organizationId },
            create: {
                organizationId,
                planId,
                status: 'trialing',
                trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14-day trial
            },
            update: {
                planId,
            },
            include: { plan: true },
        })

        return successResponse(subscription, 201)
    })
}
