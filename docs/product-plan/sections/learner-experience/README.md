# Learner Experience

## Overview
The primary interface for students enrolled in cohorts. Provides a dashboard showing active course progress, attendance, upcoming sessions, pending assignments, and announcements. Learners can navigate into course content, watch videos, join live sessions, submit assignments, attempt assessments, and download certificates upon completion.

## User Flows
- View dashboard with progress summary, upcoming session, and pending tasks
- Browse course modules and content (videos, PDFs, links)
- Join scheduled live sessions via Zoom/Meet links
- Submit assignments (file or link) before due dates
- Attempt timed assessments/quizzes
- View progress and attendance percentages
- Download certificate when course is completed
- Read cohort announcements

## UI Requirements
- Dashboard as landing view with progress cards, upcoming session, and task list
- Course view with collapsible module list showing completion status
- Content viewer for videos (embedded), PDFs, and links
- Assignment submission form with file upload or link input
- Assessment interface with timer, question navigation, and auto-submit
- Progress indicators throughout (percentage bars, checkmarks)
- Certificate preview and download button

## Files

- `types.ts` - TypeScript interfaces for all data types and component props
- `sample-data.json` - Sample data for development and testing
- `components/LearnerDashboard.tsx` - Main dashboard component
- `tests.md` - TDD test specifications
