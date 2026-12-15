// =============================================================================
// Data Types
// =============================================================================

export interface User {
  id: string;
  name: string;
  email: string;
  role: "learner" | "mentor" | "admin" | "super_admin";
}

export interface Context {
  courseName: string;
  cohortName: string;
  currentModule: string;
  progress: number;
  pendingAssignments: number;
  upcomingSession: string | null;
}

export interface ConversationSummary {
  id: string;
  title: string;
  preview: string;
  status?: "open" | "resolved";
  needsAction?: boolean;
  closedAt?: string | null;
  createdAt: string;
  messageCount: number;
}

export interface Conversation {
  id: string;
  title: string;
  status?: "open" | "resolved";
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  role: "user" | "assistant" | "staff";
  content: string;
  senderName?: string | null;
  createdAt: string;
}

export interface SuggestedQuestion {
  id: string;
  text: string;
  category: "progress" | "content" | "schedule" | "assignments" | "general";
}

// =============================================================================
// Component Props
// =============================================================================

export interface AIAssistantProps {
  currentUser: User;
  context: Context;
  conversations: ConversationSummary[];
  activeConversation: Conversation | null;
  messages: Message[];
  suggestedQuestions: SuggestedQuestion[];
  isTyping: boolean;
  /** When true, the input is locked and a "Start new chat" CTA replaces it. */
  isResolved?: boolean;
  /** When true, the "New Chat" sidebar button is hidden. */
  hasOpenConversation?: boolean;
  /** Conversation has been taken over by a staff member; suppress "AI is thinking". */
  isHumanMode?: boolean;
  /** Name of the staff member handling this conversation in human mode. */
  assignedStaffName?: string | null;
  onSendMessage?: (content: string) => void;
  onSelectSuggestedQuestion?: (questionId: string) => void;
  onNewConversation?: () => void;
  onSelectConversation?: (conversationId: string) => void;
  onDeleteConversation?: (conversationId: string) => void;
  onEscalateToSupport?: () => void;
  /** Learner clicks "Yes, this resolved my question" → close current thread. */
  onCloseConversation?: () => void;
}
