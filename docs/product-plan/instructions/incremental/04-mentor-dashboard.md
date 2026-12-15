# Milestone 4: Mentor Dashboard

## Overview
The instructor's command center for managing assigned cohorts, scheduling sessions, grading submissions, and monitoring learner progress.

## Specification

### Two-Level View

**Level 1: Cohort List**
When no cohort is selected:
- Page header with title
- Quick stats (active cohorts, pending reviews, upcoming sessions)
- Grid of cohort cards

**Level 2: Cohort Detail**
When a cohort is selected:
- Back button to cohort list
- Cohort header with name and schedule button
- Analytics cards (learners, progress, attendance, at-risk count)
- Tabbed interface:
  - Learners: List with progress and status
  - Sessions: Scheduled and past sessions
  - Assignments: Submissions to grade
  - Announcements: Create and view

### Layout
- Full-width container: `max-w-6xl`
- Cohort grid: 2 columns on desktop

## Components

### MentorDashboard
Main component handling both views.

Key props:
- `currentUser`: Logged-in mentor
- `cohorts`: Assigned cohorts with summaries
- `selectedCohort`: Currently selected cohort (null for list view)
- `learners`: Learners in selected cohort
- `sessions`: Sessions for selected cohort
- `submissions`: Pending and graded submissions
- `announcements`: Cohort announcements
- `analytics`: Cohort health metrics

Callbacks:
- `onSelectCohort`: Select/deselect cohort
- `onViewLearner`: Open learner detail
- `onScheduleSession`: Open session scheduler
- `onEditSession` / `onStartSession`: Session actions
- `onGradeSubmission`: Open grading interface
- `onCreateAnnouncement`: Post announcement

### CohortCard
Summary card for cohort list.

Shows:
- Cohort name and course
- Status badge (active, upcoming, completed)
- Metrics grid (learners, progress, attendance, pending)
- Date range
- Chevron indicator

### LearnerRow
Learner list item.

Shows:
- Avatar (initials fallback)
- Name and email
- Progress percentage
- Attendance percentage
- Status badge (ahead, on_track, at_risk)

Status styling:
- Ahead: neutral colors
- On track: stone colors
- At risk: red colors

### SessionCard
Session management card.

Shows:
- Video icon with status styling
- Title and scheduled time
- Duration
- Start button (for upcoming with link)
- Add Link button (for upcoming without link)
- Attendee count (for completed)

### SubmissionCard
Assignment review card.

Shows:
- Assignment title
- Learner name
- Submission date
- Link to view submission
- Grade button or graded score

## Styling Notes

- Tab bar: Pills style with `bg-neutral-900 text-white` for active
- At-risk learners: Red badge with warning icon
- Sessions: Icon background changes based on status
- Empty state: Centered message when no items

## Reference Implementation

See `sections/mentor-dashboard/components/` for complete code.

## Sample Data

Use `sections/mentor-dashboard/sample-data.json` for development.

## Acceptance Criteria

See `sections/mentor-dashboard/tests.md` for full test specifications.

Key tests:
- [ ] Cohort list displays with metrics
- [ ] Clicking cohort shows detail view
- [ ] Back button returns to list (clears selection)
- [ ] Learner status colors are correct
- [ ] Session cards show appropriate actions
- [ ] Submissions can be graded
- [ ] Tabs switch content correctly
