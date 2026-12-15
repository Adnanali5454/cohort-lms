# Mentor Dashboard

## Overview
The instructor's command center for managing assigned cohorts. Mentors can view their cohorts, schedule and conduct live sessions, mark attendance, review and grade assignment submissions, post announcements, and monitor overall cohort health through performance metrics.

## User Flows
- View list of assigned cohorts with status indicators
- Open cohort detail to see enrolled learners and their progress
- Schedule new live sessions with date, time, and meeting link
- Mark attendance for sessions (manual override capability)
- Review assignment submissions with grading and feedback
- Post announcements to a cohort
- View cohort analytics (completion rates, attendance %, performance distribution)

## UI Requirements
- Cohort list as primary view with cards showing key metrics
- Cohort detail page with tabs: Learners, Sessions, Assignments, Announcements
- Session scheduling modal with date/time picker and link input
- Attendance table with checkboxes and bulk actions
- Assignment review interface with submission preview, grade input, and feedback textarea
- Announcement composer with rich text
- Analytics cards and charts for cohort health

## Files

- `types.ts` - TypeScript interfaces for all data types and component props
- `sample-data.json` - Sample data for development and testing
- `components/MentorDashboard.tsx` - Main dashboard component
- `tests.md` - TDD test specifications
