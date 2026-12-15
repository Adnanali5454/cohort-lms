import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'

// GET /api/admin/ai-knowledge - List all KB entries for the admin's org
export async function GET() {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    const organizationId = session.user.organizationId
    if (!organizationId) return errorResponse('Organization required', 400)

    const entries = await prisma.aIKnowledgeEntry.findMany({
      where: { organizationId },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    })

    return successResponse(
      entries.map((e) => ({
        id: e.id,
        question: e.question,
        answer: e.answer,
        category: e.category,
        isActive: e.isActive,
        displayOrder: e.displayOrder,
        createdAt: e.createdAt.toISOString(),
        updatedAt: e.updatedAt.toISOString(),
      }))
    )
  })
}

// POST /api/admin/ai-knowledge - Create a new entry
export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    const organizationId = session.user.organizationId
    if (!organizationId) return errorResponse('Organization required', 400)

    const body = await request.json()
    const { question, answer, category, displayOrder, isActive } = body

    if (!question || typeof question !== 'string' || !question.trim()) {
      return errorResponse('Question is required')
    }
    if (!answer || typeof answer !== 'string' || !answer.trim()) {
      return errorResponse('Answer is required')
    }

    const created = await prisma.aIKnowledgeEntry.create({
      data: {
        organizationId,
        question: question.trim(),
        answer: answer.trim(),
        category: category?.trim() || null,
        displayOrder: typeof displayOrder === 'number' ? displayOrder : null,
        isActive: isActive !== false,
        createdById: session.user.id,
      },
    })

    return successResponse({
      id: created.id,
      question: created.question,
      answer: created.answer,
      category: created.category,
      isActive: created.isActive,
      displayOrder: created.displayOrder,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    }, 201)
  })
}
