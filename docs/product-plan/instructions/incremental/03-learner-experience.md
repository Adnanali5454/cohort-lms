# Milestone 3: Learner Experience

## Overview
The primary interface for enrolled learners to access courses, track progress, join sessions, and complete assignments.

## Specification

### Dashboard View
Main landing page showing:
- Welcome header with user name
- Course/cohort context
- Progress overview with circular progress ring
- Stats grid (attendance, assignments, assessment avg, last active)
- Course modules with expandable content lists
- Upcoming session card
- Pending tasks (assignments & assessments)
- Announcements with unread badge
- Certificate download (when completed)

### Layout
- Two-column on desktop: main content (2/3) + sidebar (1/3)
- Single column on mobile
- Max width container: `max-w-6xl`

## Components

### LearnerDashboard
Main dashboard component.

Key props:
- `currentUser`: Logged-in learner
- `course`: Enrolled course info
- `cohort`: Current cohort
- `progress`: Completion, attendance, scores
- `modules`: Course modules with content
- `upcomingSession`: Next live session
- `pendingAssignments`: Assignments to complete
- `pendingAssessments`: Assessments to attempt
- `announcements`: Cohort announcements
- `certificate`: Available if course completed

Callbacks:
- `onViewContent`: Open content item
- `onJoinSession`: Join live session
- `onSubmitAssignment`: Open assignment submission
- `onStartAssessment`: Start assessment
- `onDownloadCertificate`: Download certificate
- `onMarkAnnouncementRead`: Mark announcement read

### ProgressRing
Circular SVG progress indicator.

```tsx
interface ProgressRingProps {
  percentage: number
  size?: number // default 120
}
```

### StatCard
Metric display card.

```tsx
interface StatCardProps {
  label: string
  value: string | number
  icon: React.ElementType
  trend?: string
}
```

### ModuleAccordion
Expandable module with content list.

```tsx
interface ModuleAccordionProps {
  module: Module
  onViewContent?: (contentId: string) => void
}
```

Content items show:
- Icon based on type (video, pdf, link) or lock/check status
- Title (strikethrough if completed)
- Duration if available

## Styling Notes

- Progress section: Card with border, padding 6
- Module accordion: Collapsed by default if completed, expanded if not
- Locked content: `opacity-50`, `cursor-not-allowed`
- Completed content: Line-through text
- Announcement unread dot: Small circle indicator

## Reference Implementation

See `sections/learner-experience/components/` for complete code.

## Sample Data

Use `sections/learner-experience/sample-data.json` for development.

## Acceptance Criteria

See `sections/learner-experience/tests.md` for full test specifications.

Key tests:
- [ ] Progress ring displays correct percentage
- [ ] Modules expand/collapse correctly
- [ ] Content items show appropriate icons
- [ ] Locked content is not clickable
- [ ] Upcoming session displays with join button
- [ ] Pending tasks show due dates
- [ ] Announcements show unread indicator
