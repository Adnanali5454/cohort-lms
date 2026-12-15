import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
    successResponse,
    errorResponse,
    requireRole,
    withApiHandler,
} from '@/app/lib/api-utils'

// GET /api/subscriptions/plans - List all active subscription plans
export async function GET() {
    return withApiHandler(async () => {
        const plans = await prisma.subscriptionPlan.findMany({
            where: { isActive: true },
            orderBy: { sortOrder: 'asc' },
        })

        return successResponse(plans)
    })
}

// POST /api/subscriptions/plans - Create a new plan (super_admin only)
export async function POST(request: NextRequest) {
    return withApiHandler(async () => {
        await requireRole(['super_admin'])

        const body = await request.json()
        const {
            name,
            description,
            price,
            currency,
            interval,
            maxLearners,
            maxCourses,
            maxMentors,
            maxStorage,
            features,
            sortOrder,
        } = body

        if (!name || price === undefined) {
            return errorResponse('name and price are required')
        }

        const plan = await prisma.subscriptionPlan.create({
            data: {
                name,
                description,
                price,
                currency: currency || 'INR',
                interval: interval || 'monthly',
                maxLearners: maxLearners || 50,
                maxCourses: maxCourses || 5,
                maxMentors: maxMentors || 5,
                maxStorage: maxStorage || 10,
                features: features || [],
                sortOrder: sortOrder || 0,
            },
        })

        return successResponse(plan, 201)
    })
}

// PUT handler for updating plans
export async function PUT(request: NextRequest) {
    return withApiHandler(async () => {
        await requireRole(['super_admin'])

        const body = await request.json()
        const { id, ...data } = body

        if (!id) {
            return errorResponse('Plan id is required')
        }

        const plan = await prisma.subscriptionPlan.update({
            where: { id },
            data,
        })

        return successResponse(plan)
    })
}

// DELETE handler for deactivating plans
export async function DELETE(request: NextRequest) {
    return withApiHandler(async () => {
        await requireRole(['super_admin'])

        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')

        if (!id) {
            return errorResponse('Plan id is required')
        }

        // Soft delete — just deactivate
        const plan = await prisma.subscriptionPlan.update({
            where: { id },
            data: { isActive: false },
        })

        return successResponse(plan)
    })
}
