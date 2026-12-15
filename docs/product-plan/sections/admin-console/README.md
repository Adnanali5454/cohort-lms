# Admin Console

## Overview
Organization-level management interface for admins. Enables creation and management of users, courses, cohorts, and content. Provides access to reports, analytics, and platform configuration. This is the operational hub for running the learning business.

## User Flows
- Manage users: view list, create new users (with role assignment), edit, deactivate
- Manage courses: create courses with modules, upload content, configure assignments/assessments
- Manage cohorts: create cohorts linked to courses, assign mentors, enroll learners, set dates
- View and export reports: completion rates, attendance, CSAT/NPS, drop-off analytics
- Collect and view feedback from learners
- Track placements (optional feature): record job placements for learners

## UI Requirements
- Tabbed or sidebar navigation within admin: Users, Courses, Cohorts, Reports, Feedback, Placements
- Data tables with search, filter, and pagination for all list views
- Multi-step forms for creating courses (info → modules → content → assignments)
- Cohort creation wizard: select course → set dates → assign mentor → enroll learners
- Report dashboards with metric cards, charts, and CSV export
- Feedback list with ratings and comment previews

## Files

- `types.ts` - TypeScript interfaces for all data types and component props
- `sample-data.json` - Sample data for development and testing
- `components/AdminConsole.tsx` - Main console component
- `tests.md` - TDD test specifications
