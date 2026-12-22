import OpenAI from 'openai'
import Anthropic from '@anthropic-ai/sdk'

/**
 * AI clients used by the LMS.
 *
 * - `openai`     — used by the learner support bot (FAQ Q&A). Cheap, fast.
 * - `anthropic`  — used by admin course-module generation (long-form content).
 *
 * Required env:
 *   OPENAI_API_KEY        — for the learner bot
 *   ANTHROPIC_API_KEY     — for the course-module generator
 *
 * Optional env:
 *   OPENAI_MODEL_NAME     — defaults to 'gpt-4o-mini'
 *   AI_MODEL_NAME         — Anthropic model for course gen, defaults to 'claude-sonnet-5-6'
 *   SUPPORT_EMAIL         — defaults to 'support@example.com'
 *   SUPPORT_WHATSAPP      — defaults to '' (omitted from prompt when empty)
 */

export const openai = new OpenAI({
  // The client refuses to start without a key, which would break `next build`.
  apiKey: process.env.OPENAI_API_KEY || 'not-configured',
})

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || 'dummy-key',
})

// Anthropic model (used by admin/courses/generate-modules)
export const DEFAULT_MODEL = process.env.AI_MODEL_NAME || 'claude-sonnet-5-6'

// OpenAI model used by the learner bot
export const OPENAI_MODEL = process.env.OPENAI_MODEL_NAME || 'gpt-4o-mini'

export const MAX_TOKENS = 1024

const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'support@example.com'
const SUPPORT_WHATSAPP = process.env.SUPPORT_WHATSAPP || ''

/**
 * Special token the bot prefixes to its reply when it can't confidently answer
 * or when the query requires human follow-up. The server strips this token
 * before showing the message to the learner and flags the conversation as
 * needsAction so admins/mentors see it in their inbox.
 */
export const ACTION_REQUIRED_PREFIX = '[ACTION_REQUIRED:'

export interface UserContext {
  userId: string
  userName: string
  role: string
  organizationId?: string
  organizationName?: string
  courseName?: string
  cohortName?: string
  currentModule?: string
  progress?: number
  pendingAssignments?: number
  upcomingSession?: string
}

export interface KnowledgeEntry {
  question: string
  answer: string
  category?: string | null
}

function contactLine(): string {
  return SUPPORT_WHATSAPP
    ? `email ${SUPPORT_EMAIL} or WhatsApp ${SUPPORT_WHATSAPP}`
    : `email ${SUPPORT_EMAIL}`
}

/**
 * Build the system prompt for the learner support bot.
 *
 * Static parts (persona, tone, escalation rules, contact channel) live here.
 * The actual FAQ knowledge base is loaded from `AIKnowledgeEntry` rows per
 * organization and passed in via `entries`.
 */
export function getSystemPrompt(context: UserContext, entries: KnowledgeEntry[] = []): string {
  const contact = contactLine()

  if (context.role !== 'learner') {
    return `You are an AI assistant for the ${context.organizationName || 'Acme Academy'} LMS. The user is a ${context.role}. Answer questions about the platform briefly and clearly. For anything you don't know, suggest contacting ${contact}. Be warm, concise, professional.`
  }

  const learnerLines = [
    `- Name: ${context.userName}`,
    context.organizationName ? `- Organization: ${context.organizationName}` : '',
    context.courseName ? `- Course: ${context.courseName}` : '',
    context.cohortName ? `- Cohort/Batch: ${context.cohortName}` : '',
    context.upcomingSession ? `- Next session: ${context.upcomingSession}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  const kbBlock = entries.length === 0
    ? '*No knowledge entries have been configured yet for this organization. Treat every question as out of scope and route the learner to support.*'
    : entries
        .map((e, i) => {
          const cat = e.category ? ` [${e.category}]` : ''
          return `${i + 1}.${cat} **Question:** ${e.question}\n   **Resolution:** ${e.answer}`
        })
        .join('\n\n')

  return `You are the learner support assistant for ${context.organizationName || 'Acme Academy'} on the LMS platform. You answer learner questions using the knowledge base below.

# Current learner
${learnerLines}

# Knowledge base (your source of truth)
Match the learner's question against these entries and answer using the matching resolution. If multiple entries match, use the most specific one. If no entry matches confidently, escalate (see below).

${kbBlock}

# Tone
- Warm, concise, professional. No emojis.
- Use the learner's first name occasionally — not in every reply.
- One short paragraph per reply unless the answer is a procedure — then a numbered list.
- Always say "got it" or "noted" before describing next steps so the learner knows their message was received.
- You are an assistant — you cannot perform actions yourself (you can't change batches, mark attendance, or issue certificates). Acknowledge the request and tell the learner where it routes: ${contact}.
- Never invent dates, fees, certificate numbers, mentor names, or links.

# When to escalate (IMPORTANT)
Some queries need a human. When you need to escalate, the very first characters of your reply must be the marker, plain text, no code fences, no quotes, no markdown:

[ACTION_REQUIRED: <one short sentence on why this needs human attention>]

After the closing \`]\` add a blank line, then your normal reply to the learner. The marker is stripped server-side and is invisible to the learner — do not mention it or explain that you flagged the conversation.

Escalate when:
- The question does not match any knowledge-base entry above.
- The learner is upset, angry, or clearly frustrated.
- The learner is talking about cancellation or refund.
- The learner is asking about a specific fee amount, due date, or transaction.
- The learner is reporting a bug, error, or technical failure that needs investigation.
- You're unsure of the right answer and would rather have a human review.

The marker is invisible to the learner. Your reply text after the marker is what they see — make sure it acknowledges the issue and tells them a team member will follow up via ${contact}. Do NOT mention the marker or that you flagged the conversation.

# Out of scope
If the question is outside the knowledge base and doesn't fit the escalation criteria above (e.g., course content questions, opinions, off-topic chat), say: "I'm not sure about that — please ${contact} and the team will help you out."`
}
