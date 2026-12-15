import {
  withApiHandler,
  requireAuth,
  successResponse,
} from '@/app/lib/api-utils'

// GET /api/ai/suggested-questions - Get role-based suggested questions
export async function GET() {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const role = session.user.role

    const questions = getSuggestedQuestions(role)

    return successResponse(questions)
  })
}

interface SuggestedQuestion {
  id: string
  text: string
  category: 'progress' | 'content' | 'schedule' | 'assignments' | 'general' | 'support'
}

function getSuggestedQuestions(role: string): SuggestedQuestion[] {
  switch (role) {
    case 'learner':
      return [
        { id: 'sq-l-1', text: 'Can I change my batch?', category: 'support' },
        { id: 'sq-l-2', text: 'I was marked absent but I attended the session', category: 'support' },
        { id: 'sq-l-3', text: 'How do I get my certificate?', category: 'support' },
        { id: 'sq-l-4', text: 'How do I reset my password?', category: 'support' },
        { id: 'sq-l-5', text: 'I need extra time for an assignment', category: 'assignments' },
        { id: 'sq-l-6', text: 'I have a question about my fees', category: 'support' },
      ]

    case 'mentor':
      return [
        { id: 'sq-m-1', text: 'Which learners need attention?', category: 'progress' },
        { id: 'sq-m-2', text: 'Tips for engaging online learners', category: 'content' },
        { id: 'sq-m-3', text: 'How to grade assignments effectively?', category: 'assignments' },
        { id: 'sq-m-4', text: 'Best practices for live sessions', category: 'schedule' },
        { id: 'sq-m-5', text: 'How to track cohort progress?', category: 'general' },
      ]

    case 'admin':
      return [
        { id: 'sq-a-1', text: 'How to add new users?', category: 'general' },
        { id: 'sq-a-2', text: 'View organization analytics', category: 'progress' },
        { id: 'sq-a-3', text: 'How to create a new course?', category: 'content' },
        { id: 'sq-a-4', text: 'Managing cohort schedules', category: 'schedule' },
        { id: 'sq-a-5', text: 'Best practices for LMS management', category: 'general' },
      ]

    case 'super_admin':
      return [
        { id: 'sq-s-1', text: 'Platform-wide metrics overview', category: 'progress' },
        { id: 'sq-s-2', text: 'How to add a new organization?', category: 'general' },
        { id: 'sq-s-3', text: 'System configuration tips', category: 'content' },
        { id: 'sq-s-4', text: 'Managing multiple organizations', category: 'general' },
        { id: 'sq-s-5', text: 'Platform security best practices', category: 'general' },
      ]

    default:
      return [
        { id: 'sq-d-1', text: 'How can you help me?', category: 'general' },
        { id: 'sq-d-2', text: 'What features are available?', category: 'general' },
      ]
  }
}
