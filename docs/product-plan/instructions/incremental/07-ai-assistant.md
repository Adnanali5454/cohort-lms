# Milestone 7: AI Assistant

## Overview
Intelligent chatbot interface for learner support and course queries with conversation history.

## Specification

### Layout
- Two-panel layout:
  - **Sidebar (272px)**: New chat button, conversation list, context info, support escalation
  - **Main chat area**: Header, messages, input

### Sidebar
- New Chat button
- Scrollable conversation list
- Context panel: Course name, cohort, current module, progress %
- "Talk to Support" escalation button

### Chat Area
- Header with AI avatar, title, subtitle
- Messages area:
  - Empty state: Icon, "How can I help?", suggested questions
  - With messages: Alternating bubbles, typing indicator
- Input area:
  - Suggested question chips (when messages exist)
  - Textarea with send button

### Message Rendering
- User messages: Right-aligned, dark background
- Assistant messages: Left-aligned, light background
- Support for:
  - Bold text (`**text**`)
  - Code blocks (` ``` `)
- Timestamp on each message

## Components

### AIAssistant
Main chat interface.

Key props:
- `currentUser`: Logged-in user
- `context`: Course/progress context
- `conversations`: Previous conversations
- `activeConversation`: Selected conversation
- `messages`: Messages in active conversation
- `suggestedQuestions`: Quick action questions
- `isTyping`: Show typing indicator

Callbacks:
- `onSendMessage`: Send user message
- `onSelectSuggestedQuestion`: Use quick question
- `onNewConversation`: Start new chat
- `onSelectConversation`: Switch conversation
- `onDeleteConversation`: Remove conversation
- `onEscalateToSupport`: Request human help

### MessageBubble
Individual message display.

```tsx
interface MessageBubbleProps {
  message: Message
}
```

Features:
- Different styling for user vs assistant
- Markdown-lite parsing (bold, code blocks)
- Timestamp display

### TypingIndicator
Animated dots while AI responds.

Three bouncing dots with staggered animation delays.

### SuggestedQuestionChip
Quick action button.

Shows icon based on category (progress, content, schedule, assignments, general) and question text.

### ConversationItem
Conversation list entry.

Shows:
- Message icon
- Title (truncated)
- Preview (truncated)
- Delete button (on hover)
- Active state highlight

## Styling Notes

- Sidebar: Separate sections with borders
- Message bubbles: Rounded-2xl, different backgrounds
- User message: `bg-neutral-900 text-white`
- Assistant message: `bg-stone-100 text-neutral-900`
- Code blocks: Monospace, different background from message
- Typing dots: `animate-bounce` with delays
- Input textarea: Auto-resize, max-height limit
- Send button: Disabled when empty or typing

## Reference Implementation

See `sections/ai-assistant/components/` for complete code.

## Sample Data

Use `sections/ai-assistant/sample-data.json` for development.

## Acceptance Criteria

See `sections/ai-assistant/tests.md` for full test specifications.

Key tests:
- [ ] Empty state shows suggested questions
- [ ] Messages render with correct alignment
- [ ] Bold and code blocks parse correctly
- [ ] Typing indicator animates
- [ ] Conversations can be switched
- [ ] Delete removes conversation
- [ ] Enter sends message (Shift+Enter for newline)
- [ ] Context panel shows current progress
