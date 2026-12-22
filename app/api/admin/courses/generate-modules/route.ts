import { anthropic, DEFAULT_MODEL } from '@/app/lib/openai'
import Anthropic from '@anthropic-ai/sdk'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'

interface GeneratedModule {
  title: string
  description: string
  order: number
}

// POST /api/admin/courses/generate-modules
// Generate course modules using AI based on course title and description
export async function POST(request: Request) {
  return withApiHandler(async () => {
    await requireRole(['admin'])
    await requireOrganization()

    const body = await request.json()
    const { title, description, moduleCount = 5 } = body

    if (!title) {
      return errorResponse('Course title is required')
    }

    const prompt = `You are an expert instructional designer. Generate ${moduleCount} course modules for a course titled "${title}"${description ? ` with the following description: "${description}"` : ''}.

For each module, provide:
1. A clear, concise title
2. A detailed description (2-3 sentences) explaining what learners will learn

Return ONLY a valid JSON array with this exact structure, no additional text:
[
  {
    "title": "Module 1: Introduction to...",
    "description": "In this module, learners will...",
    "order": 1
  }
]

Make the modules progressive, building upon each other. Start with fundamentals and move to advanced topics. Include practical exercises or projects where appropriate.`

    try {
      const completion = await anthropic.messages.create({
        model: DEFAULT_MODEL,
        system: 'You are an expert instructional designer who creates well-structured course curricula. Always respond with valid JSON only.',
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        // Current models think before they answer, and thinking counts towards this limit
        max_tokens: 8000,
      })

      const content = completion.content
        .map((block) => (block.type === 'text' ? block.text : ''))
        .join('')

      if (!content) {
        return errorResponse('Failed to generate modules - no response from AI')
      }

      // Parse the JSON response
      let modules: GeneratedModule[]
      try {
        // Handle potential markdown code blocks
        const jsonContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
        modules = JSON.parse(jsonContent)
      } catch {
        console.error('Failed to parse AI response:', content)
        return errorResponse('Failed to parse AI response. Please try again.')
      }

      // Validate the structure
      if (!Array.isArray(modules) || modules.length === 0) {
        return errorResponse('Invalid module structure generated')
      }

      // Ensure each module has required fields
      modules = modules.map((m, index) => ({
        title: m.title || `Module ${index + 1}`,
        description: m.description || '',
        order: m.order ?? index + 1,
      }))

      return successResponse({
        modules,
        usage: {
          inputTokens: completion.usage.input_tokens,
          outputTokens: completion.usage.output_tokens,
        },
      })
    } catch (error) {
      console.error('AI API error:', error)
      if (error instanceof Anthropic.APIError) {
        if (error.status === 401) {
          return errorResponse('Invalid AI API key', 500)
        }
        if (error.status === 429) {
          return errorResponse('Rate limit exceeded. Please try again later.', 429)
        }
        return errorResponse(`AI API error: ${error.message}`, error.status || 500)
      }
      return errorResponse('Failed to generate modules. Please try again.')
    }
  })
}
