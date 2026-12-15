import {
  Send,
  Plus,
  MessageSquare,
  Trash2,
  Headphones,
  Sparkles,
  BookOpen,
  Calendar,
  ClipboardList,
  HelpCircle,
  ChevronRight,
} from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import type {
  AIAssistantProps,
  Message,
  ConversationSummary,
  SuggestedQuestion,
} from '../types'

// =============================================================================
// Sub-components
// =============================================================================

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-3 ${
          isUser
            ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
            : 'bg-stone-100 text-neutral-900 dark:bg-stone-800 dark:text-neutral-100'
        }`}
      >
        <div className="whitespace-pre-wrap text-sm leading-relaxed">
          {message.content.split('```').map((part, i) => {
            if (i % 2 === 1) {
              // Code block
              return (
                <pre
                  key={i}
                  className={`my-2 overflow-x-auto rounded-lg p-3 text-xs ${
                    isUser
                      ? 'bg-neutral-800 text-neutral-100 dark:bg-neutral-200 dark:text-neutral-800'
                      : 'bg-stone-200 text-neutral-900 dark:bg-stone-700 dark:text-neutral-100'
                  }`}
                >
                  <code>{part.replace(/^[\w]*\n/, '')}</code>
                </pre>
              )
            }
            // Regular text - handle bold
            return part.split('**').map((segment, j) => {
              if (j % 2 === 1) {
                return <strong key={`${i}-${j}`}>{segment}</strong>
              }
              return <span key={`${i}-${j}`}>{segment}</span>
            })
          })}
        </div>
        <p
          className={`mt-1 text-xs ${
            isUser
              ? 'text-neutral-300 dark:text-neutral-600'
              : 'text-stone-500 dark:text-stone-400'
          }`}
        >
          {new Date(message.createdAt).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
          })}
        </p>
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1 rounded-2xl bg-stone-100 px-4 py-3 dark:bg-stone-800">
        <span className="h-2 w-2 animate-bounce rounded-full bg-stone-400 [animation-delay:-0.3s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-stone-400 [animation-delay:-0.15s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-stone-400" />
      </div>
    </div>
  )
}

function SuggestedQuestionChip({
  question,
  onClick,
}: {
  question: SuggestedQuestion
  onClick?: () => void
}) {
  const categoryIcons = {
    progress: BookOpen,
    content: Sparkles,
    schedule: Calendar,
    assignments: ClipboardList,
    general: HelpCircle,
  }

  const Icon = categoryIcons[question.category]

  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-4 py-2 text-sm text-neutral-900 transition-colors hover:border-stone-300 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-neutral-100 dark:hover:border-stone-600 dark:hover:bg-stone-800"
    >
      <Icon className="h-4 w-4 text-stone-500 dark:text-stone-400" />
      {question.text}
    </button>
  )
}

function ConversationItem({
  conversation,
  isActive,
  onClick,
  onDelete,
}: {
  conversation: ConversationSummary
  isActive: boolean
  onClick?: () => void
  onDelete?: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`group flex w-full items-start gap-3 rounded-lg p-3 text-left transition-colors ${
        isActive
          ? 'bg-stone-100 dark:bg-stone-800'
          : 'hover:bg-stone-50 dark:hover:bg-stone-800/50'
      }`}
    >
      <MessageSquare className="mt-0.5 h-4 w-4 flex-shrink-0 text-stone-400" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
          {conversation.title}
        </p>
        <p className="truncate text-xs text-stone-500 dark:text-stone-400">
          {conversation.preview}
        </p>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation()
          onDelete?.()
        }}
        className="hidden rounded p-1 text-stone-400 hover:bg-stone-200 hover:text-stone-600 group-hover:block dark:hover:bg-stone-700 dark:hover:text-stone-300"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </button>
  )
}

// =============================================================================
// Main Component
// =============================================================================

export function AIAssistant({
  currentUser,
  context,
  conversations,
  activeConversation,
  messages,
  suggestedQuestions,
  isTyping,
  onSendMessage,
  onSelectSuggestedQuestion,
  onNewConversation,
  onSelectConversation,
  onDeleteConversation,
  onEscalateToSupport,
}: AIAssistantProps) {
  const [inputValue, setInputValue] = useState('')
  const [showSidebar, setShowSidebar] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  const handleSend = () => {
    if (inputValue.trim()) {
      onSendMessage?.(inputValue.trim())
      setInputValue('')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex h-screen bg-stone-50 dark:bg-stone-950">
      {/* Sidebar */}
      <aside
        className={`flex w-72 flex-col border-r border-stone-200 bg-stone-50 dark:border-stone-800 dark:bg-stone-900 ${
          showSidebar ? '' : 'hidden lg:flex'
        }`}
      >
        {/* New Chat Button */}
        <div className="border-b border-stone-200 p-4 dark:border-stone-800">
          <button
            onClick={() => onNewConversation?.()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-stone-200 px-4 py-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-neutral-100 dark:hover:bg-stone-800"
          >
            <Plus className="h-4 w-4" />
            New Chat
          </button>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto p-2">
          <div className="space-y-1">
            {conversations.map((conv) => (
              <ConversationItem
                key={conv.id}
                conversation={conv}
                isActive={activeConversation?.id === conv.id}
                onClick={() => onSelectConversation?.(conv.id)}
                onDelete={() => onDeleteConversation?.(conv.id)}
              />
            ))}
          </div>
        </div>

        {/* Context Info */}
        <div className="border-t border-stone-200 p-4 dark:border-stone-800">
          <p className="text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Context
          </p>
          <div className="mt-2 space-y-1 text-xs text-stone-600 dark:text-stone-400">
            <p>{context.courseName}</p>
            <p>{context.cohortName}</p>
            <p>Module: {context.currentModule}</p>
            <p>Progress: {context.progress}%</p>
          </div>
        </div>

        {/* Escalation */}
        <div className="border-t border-stone-200 p-4 dark:border-stone-800">
          <button
            onClick={() => onEscalateToSupport?.()}
            className="flex w-full items-center gap-2 rounded-lg border border-stone-200 px-4 py-2 text-sm text-stone-600 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
          >
            <Headphones className="h-4 w-4" />
            Talk to Support
          </button>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex flex-1 flex-col">
        {/* Chat Header */}
        <header className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-6 py-4 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-900 dark:bg-neutral-100">
              <Sparkles className="h-5 w-5 text-white dark:text-neutral-900" />
            </div>
            <div>
              <h1 className="font-semibold text-neutral-900 dark:text-neutral-100">
                AI Assistant
              </h1>
              <p className="text-sm text-stone-500 dark:text-stone-400">
                Ask anything about your course
              </p>
            </div>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center">
              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-stone-100 dark:bg-stone-800">
                <Sparkles className="h-8 w-8 text-stone-400" />
              </div>
              <h2 className="mb-2 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                How can I help you today?
              </h2>
              <p className="mb-6 text-center text-sm text-stone-500 dark:text-stone-400">
                Ask me about your course, assignments, schedule, or anything else.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {suggestedQuestions.map((question) => (
                  <SuggestedQuestionChip
                    key={question.id}
                    question={question}
                    onClick={() => onSelectSuggestedQuestion?.(question.id)}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {isTyping && <TypingIndicator />}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="border-t border-stone-200 bg-stone-50 px-6 py-4 dark:border-stone-800 dark:bg-stone-900">
          {messages.length > 0 && (
            <div className="mb-3 flex gap-2 overflow-x-auto pb-2">
              {suggestedQuestions.slice(0, 3).map((question) => (
                <button
                  key={question.id}
                  onClick={() => onSelectSuggestedQuestion?.(question.id)}
                  className="flex-shrink-0 rounded-full border border-stone-200 px-3 py-1.5 text-xs text-stone-600 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
                >
                  {question.text}
                </button>
              ))}
            </div>
          )}
          <div className="flex items-end gap-3">
            <div className="relative flex-1">
              <textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your message..."
                rows={1}
                className="max-h-32 w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-neutral-900 placeholder-stone-500 focus:border-neutral-500 focus:bg-stone-50 focus:outline-none focus:ring-1 focus:ring-neutral-500 dark:border-stone-700 dark:bg-stone-800 dark:text-neutral-100 dark:placeholder-stone-400 dark:focus:bg-stone-900"
                style={{
                  minHeight: '48px',
                  height: 'auto',
                }}
              />
            </div>
            <button
              onClick={handleSend}
              disabled={!inputValue.trim() || isTyping}
              className="flex h-12 w-12 items-center justify-center rounded-xl bg-neutral-900 text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
            >
              <Send className="h-5 w-5" />
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
