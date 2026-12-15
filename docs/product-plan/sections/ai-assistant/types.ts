// =============================================================================
// Data Types
// =============================================================================

export interface User {
  id: string
  name: string
  email: string
  role: 'learner' | 'mentor' | 'admin' | 'super_admin'
}

export interface Context {
  courseName: string
  cohortName: string
  currentModule: string
  progress: number
  pendingAssignments: number
  upcomingSession: string | null
}

export interface ConversationSummary {
  id: string
  title: string
  preview: string
  createdAt: string
  messageCount: number
}

export interface Conversation {
  id: string
  title: string
  createdAt: string
}

export interface Message {
  id: string
  conversationId: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
}

export interface SuggestedQuestion {
  id: string
  text: string
  category: 'progress' | 'content' | 'schedule' | 'assignments' | 'general'
}

// =============================================================================
// Component Props
// =============================================================================

export interface AIAssistantProps {
  /** The current user */
  currentUser: User
  /** Context about the user's course and progress */
  context: Context
  /** List of previous conversations */
  conversations: ConversationSummary[]
  /** Currently active conversation */
  activeConversation: Conversation | null
  /** Messages in the active conversation */
  messages: Message[]
  /** Suggested questions for quick actions */
  suggestedQuestions: SuggestedQuestion[]
  /** Whether the assistant is currently generating a response */
  isTyping: boolean

  // Callbacks
  /** Called when user sends a message */
  onSendMessage?: (content: string) => void
  /** Called when user clicks a suggested question */
  onSelectSuggestedQuestion?: (questionId: string) => void
  /** Called when user starts a new conversation */
  onNewConversation?: () => void
  /** Called when user selects a previous conversation */
  onSelectConversation?: (conversationId: string) => void
  /** Called when user deletes a conversation */
  onDeleteConversation?: (conversationId: string) => void
  /** Called when user wants to escalate to human support */
  onEscalateToSupport?: () => void
}
