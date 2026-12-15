# AI Assistant

## Overview

An intelligent chatbot interface for learners (and optionally mentors/admins). Provides context-aware assistance for course queries, assignment help, progress explanations, and FAQ responses. Conversations are scoped to the user's organization and enrolled courses.

## User Flows

- Open chat interface (floating button or dedicated page)
- Ask questions about course content, assignments, or progress
- Receive AI-generated answers with relevant context
- View conversation history
- Escalate to human support if needed

## UI Requirements

- Chat interface with message bubbles (user vs assistant)
- Floating chat button or sidebar panel
- Message input with send button
- Typing indicator while AI responds
- Conversation history list (previous chats)
- "Talk to support" escalation option

## Files

- `types.ts` - TypeScript interfaces for all data types and component props
- `sample-data.json` - Sample data for development and testing
- `components/AIAssistant.tsx` - Main AI assistant component
- `tests.md` - TDD test specifications
