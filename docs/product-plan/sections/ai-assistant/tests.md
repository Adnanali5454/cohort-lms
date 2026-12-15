# AI Assistant - Test Specifications

## Unit Tests

### MessageBubble Component
- [ ] User messages align to the right
- [ ] Assistant messages align to the left
- [ ] User messages have dark background (neutral-900)
- [ ] Assistant messages have light background (stone-100)
- [ ] Message content renders correctly
- [ ] Code blocks render with monospace font
- [ ] Bold text (**text**) renders as strong
- [ ] Timestamp displays in correct format (e.g., "2:30 PM")
- [ ] Long messages wrap properly

### TypingIndicator Component
- [ ] Renders three animated dots
- [ ] Dots have bounce animation
- [ ] Animation delays are staggered
- [ ] Aligns to left like assistant messages

### SuggestedQuestionChip Component
- [ ] Displays question text
- [ ] Shows correct icon based on category
- [ ] Progress category shows BookOpen icon
- [ ] Content category shows Sparkles icon
- [ ] Schedule category shows Calendar icon
- [ ] Assignments category shows ClipboardList icon
- [ ] General category shows HelpCircle icon
- [ ] Hover state changes border and background
- [ ] Triggers onClick when clicked

### ConversationItem Component
- [ ] Displays conversation title
- [ ] Displays preview text (truncated)
- [ ] Shows MessageSquare icon
- [ ] Active state has highlighted background
- [ ] Inactive state has hover effect
- [ ] Delete button hidden by default
- [ ] Delete button visible on hover
- [ ] Clicking item triggers onClick
- [ ] Clicking delete triggers onDelete
- [ ] Delete click stops propagation

### AIAssistant Component (Sidebar)
- [ ] "New Chat" button visible
- [ ] Triggers onNewConversation when clicked
- [ ] Conversation list renders all items
- [ ] Active conversation is highlighted
- [ ] Clicking conversation triggers onSelectConversation
- [ ] Delete triggers onDeleteConversation
- [ ] Context section shows course name
- [ ] Context section shows cohort name
- [ ] Context section shows current module
- [ ] Context section shows progress percentage
- [ ] "Talk to Support" button visible
- [ ] Triggers onEscalateToSupport when clicked

### AIAssistant Component (Header)
- [ ] Shows AI Assistant title
- [ ] Shows Sparkles icon in avatar
- [ ] Shows subtitle "Ask anything about your course"

### AIAssistant Component (Empty State)
- [ ] Shows when messages array is empty
- [ ] Displays Sparkles icon
- [ ] Shows "How can I help you today?" heading
- [ ] Shows descriptive subtitle
- [ ] Renders all suggested questions as chips
- [ ] Clicking chip triggers onSelectSuggestedQuestion

### AIAssistant Component (Messages View)
- [ ] Shows when messages array has items
- [ ] Renders all messages
- [ ] Shows typing indicator when isTyping is true
- [ ] Auto-scrolls to bottom on new message
- [ ] Auto-scrolls when typing indicator appears

### AIAssistant Component (Input Area)
- [ ] Textarea is visible
- [ ] Placeholder shows "Type your message..."
- [ ] Send button visible
- [ ] Send button disabled when input empty
- [ ] Send button disabled when isTyping
- [ ] Typing in textarea updates state
- [ ] Enter key sends message
- [ ] Shift+Enter adds new line
- [ ] onSendMessage called with trimmed text
- [ ] Input clears after sending
- [ ] Suggested questions visible when messages exist
- [ ] Only first 3 suggested questions shown inline

## Integration Tests

### User Flow: Start New Conversation
1. [ ] Click "New Chat" button
2. [ ] onNewConversation callback triggered
3. [ ] Empty state appears (assuming state reset)

### User Flow: Send Message
1. [ ] Type message in textarea
2. [ ] Click send button
3. [ ] onSendMessage called with message
4. [ ] Input clears
5. [ ] Message appears in chat (assuming state update)

### User Flow: Send with Enter Key
1. [ ] Type message in textarea
2. [ ] Press Enter key
3. [ ] onSendMessage called with message
4. [ ] Input clears

### User Flow: Use Suggested Question (Empty State)
1. [ ] View empty state
2. [ ] Click suggested question chip
3. [ ] onSelectSuggestedQuestion called with question ID

### User Flow: Use Suggested Question (Inline)
1. [ ] Have messages in chat
2. [ ] Click inline suggested question
3. [ ] onSelectSuggestedQuestion called with question ID

### User Flow: Switch Conversation
1. [ ] Click different conversation in sidebar
2. [ ] onSelectConversation called with conversation ID
3. [ ] Messages update (assuming state change)

### User Flow: Delete Conversation
1. [ ] Hover over conversation item
2. [ ] Delete button appears
3. [ ] Click delete button
4. [ ] onDeleteConversation called with conversation ID

### User Flow: Escalate to Support
1. [ ] Click "Talk to Support" button
2. [ ] onEscalateToSupport callback triggered

## Accessibility Tests

- [ ] Sidebar is keyboard navigable
- [ ] Conversation items are focusable
- [ ] Send button has accessible name
- [ ] Textarea has accessible label/placeholder
- [ ] Message bubbles are readable by screen reader
- [ ] Typing indicator announced to screen reader
- [ ] New Chat button is focusable
- [ ] Delete buttons are keyboard accessible

## Responsive Tests

- [ ] Sidebar hidden on mobile by default
- [ ] Sidebar visible on large screens
- [ ] Chat area takes full width on mobile
- [ ] Message bubbles adapt to screen width
- [ ] Input area sticks to bottom
- [ ] Suggested questions scroll horizontally on mobile

## Edge Cases

- [ ] Very long message content wraps properly
- [ ] Code blocks in messages scroll horizontally
- [ ] Empty conversation list shows gracefully
- [ ] No suggested questions shows gracefully
- [ ] Very long conversation title truncates
- [ ] Rapid message sending handled correctly
- [ ] isTyping toggled during send operation
