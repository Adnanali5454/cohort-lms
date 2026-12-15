import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireAuth,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'
import {
  openai,
  getSystemPrompt,
  OPENAI_MODEL,
  MAX_TOKENS,
  UserContext,
} from '@/app/lib/openai'
import OpenAI from 'openai'

// Strip the [ACTION_REQUIRED: <reason>] marker from the AI's reply if present.
// Tolerates code fences, leading whitespace, and the marker appearing on any of
// the first few lines (the model sometimes wraps it in a code block despite
// instructions). Returns the cleaned text + escalation reason (if any).
function parseEscalation(text: string): { cleaned: string; reason: string | null } {
  // Match marker anywhere in the first ~200 chars, allowing leading code fences / whitespace.
  const headWindow = text.slice(0, 400)
  const m = headWindow.match(/\[ACTION_REQUIRED\s*:\s*([^\]]*)\]/i)
  if (!m) {
    return { cleaned: text.trim(), reason: null }
  }

  const reason = m[1].trim() || 'Unspecified'
  // Remove the marker (and any code fences immediately surrounding it) from the full text
  const cleaned = text
    .replace(/```[^\n]*\n?\s*\[ACTION_REQUIRED[^\]]*\]\s*\n?```/i, '')
    .replace(/\[ACTION_REQUIRED[^\]]*\]/i, '')
    .replace(/^\s*```\s*\n?/i, '') // dangling opening fence
    .replace(/^\s*\n+/, '') // leading blank lines
    .trim()

  return {
    cleaned: cleaned || 'Got it — a team member will follow up with you shortly.',
    reason,
  }
}

// POST /api/ai/conversations/[id]/messages - Send a message and get AI response
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id
    const { id: conversationId } = await params

    const body = await request.json()
    const { content } = body

    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return errorResponse('Message content is required')
    }

    const conversation = await prisma.aIConversation.findUnique({
      where: { id: conversationId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          select: { role: true, content: true },
        },
      },
    })

    if (!conversation) {
      return errorResponse('Conversation not found', 404)
    }

    if (conversation.userId !== userId) {
      return errorResponse('Access denied', 403)
    }

    if (conversation.status === 'resolved') {
      return errorResponse('This conversation has been closed. Start a new one to keep chatting.', 409)
    }

    const userMessage = await prisma.aIMessage.create({
      data: {
        conversationId,
        role: 'user',
        content: content.trim(),
      },
    })

    // Bump the conversation timestamp so admin inbox shows recent activity.
    await prisma.aIConversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    })

    // Human-mode: a staff member has taken over. Don't call the AI — just save
    // the learner's message and return. The assigned staff replies when ready.
    if (conversation.mode === 'human') {
      return successResponse({
        userMessage: {
          id: userMessage.id,
          role: 'user',
          content: userMessage.content,
          createdAt: userMessage.createdAt.toISOString(),
        },
        humanMode: true,
        assignedTo: conversation.assignedToName ?? null,
      }, 201)
    }

    const context = (conversation.context as unknown as UserContext) || {
      userId: '',
      userName: 'User',
      role: 'learner',
    }

    // Load the org's knowledge base entries (active only, sorted by displayOrder)
    const entries = conversation.organizationId
      ? await prisma.aIKnowledgeEntry.findMany({
          where: { organizationId: conversation.organizationId, isActive: true },
          orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
          select: { question: true, answer: true, category: true },
        })
      : []

    const systemPrompt = getSystemPrompt(context, entries)

    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      ...conversation.messages.slice(-20).map((msg) => ({
        role: (msg.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
        content: msg.content,
      })),
      { role: 'user', content: content.trim() },
    ]

    try {
      const completion = await openai.chat.completions.create({
        model: OPENAI_MODEL,
        messages,
        max_tokens: MAX_TOKENS,
        temperature: 0.5,
      })

      const rawReply = completion.choices[0]?.message?.content?.trim()
        || 'I apologize, I was unable to generate a response. Please try again.'

      const { cleaned, reason } = parseEscalation(rawReply)

      const assistantMessage = await prisma.aIMessage.create({
        data: {
          conversationId,
          role: 'assistant',
          content: cleaned,
          metadata: {
            model: completion.model,
            inputTokens: completion.usage?.prompt_tokens,
            outputTokens: completion.usage?.completion_tokens,
            escalated: reason !== null,
          },
        },
      })

      // Conversation updates: first-message title + escalation flag (if any)
      const conversationUpdates: { title?: string; needsAction?: boolean; escalationReason?: string; updatedAt: Date } = {
        updatedAt: new Date(),
      }

      if (conversation.messages.length === 0 && !conversation.title) {
        const titleSeed = content.trim().slice(0, 50)
        conversationUpdates.title = titleSeed.length < content.trim().length ? titleSeed + '...' : titleSeed
      }

      if (reason !== null && !conversation.needsAction) {
        conversationUpdates.needsAction = true
        conversationUpdates.escalationReason = reason
      }

      await prisma.aIConversation.update({
        where: { id: conversationId },
        data: conversationUpdates,
      })

      return successResponse({
        userMessage: {
          id: userMessage.id,
          role: 'user',
          content: userMessage.content,
          createdAt: userMessage.createdAt.toISOString(),
        },
        assistantMessage: {
          id: assistantMessage.id,
          role: 'assistant',
          content: assistantMessage.content,
          createdAt: assistantMessage.createdAt.toISOString(),
          escalated: reason !== null,
        },
      }, 201)
    } catch (error) {
      console.error('[AI] OpenAI API error:', error)

      const errorReply = await prisma.aIMessage.create({
        data: {
          conversationId,
          role: 'assistant',
          content: 'I ran into a problem processing your message. Please try again in a moment, or email support@example.com if it keeps happening.',
          metadata: {
            error: true,
            errorMessage: error instanceof Error ? error.message : 'Unknown error',
          },
        },
      })

      return successResponse({
        userMessage: {
          id: userMessage.id,
          role: 'user',
          content: userMessage.content,
          createdAt: userMessage.createdAt.toISOString(),
        },
        assistantMessage: {
          id: errorReply.id,
          role: 'assistant',
          content: errorReply.content,
          createdAt: errorReply.createdAt.toISOString(),
          error: true,
        },
      }, 201)
    }
  })
}
