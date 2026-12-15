# Milestone 5: Admin Console

## Overview
Organization-level management interface for users, courses, cohorts, reports, feedback, and placements.

## Specification

### Tabbed Navigation
Horizontal tabs at top:
- Overview (default)
- Users
- Courses
- Cohorts
- Feedback
- Placements

### Overview Tab
- Metric cards grid (4 columns):
  - Total Users (with learner count subtitle)
  - Active Courses
  - Active Cohorts
  - Total Placements
- Completion metrics row:
  - Avg Completion Rate
  - Avg Attendance
  - Avg NPS
  - Avg CSAT
- Two-column grid:
  - Recent Feedback (3 items)
  - Recent Placements (3 items)

### Users Tab
- Header with "Add User" button
- Data table with columns: Name, Email, Role, Status
- Actions: Edit, Deactivate

### Courses Tab
- Header with "Create Course" button
- Data table with columns: Title, Duration, Type, Status, Cohorts, Learners
- Actions: Edit, Archive

### Cohorts Tab
- Header with "Create Cohort" button
- Data table with columns: Name, Course, Mentor, Status, Learners, Progress
- Actions: View, Edit

### Feedback Tab
- Card list (not table)
- Each card shows: User, Course/Session, Rating stars, NPS, Comment, Date

### Placements Tab
- Header with "Add Placement" button
- Data table with columns: Learner, Course, Company, Role, CTC, Date
- Actions: Edit, Delete

## Components

### AdminConsole
Main tabbed interface.

Key props:
- `currentUser`: Logged-in admin
- `users`: All organization users
- `courses`: All courses
- `cohorts`: All cohorts
- `feedback`: Learner feedback
- `placements`: Placement records
- `reports`: Aggregated metrics

Callbacks for CRUD operations on each entity type.

### MetricCard
Dashboard metric display.

```tsx
interface MetricCardProps {
  label: string
  value: string | number
  sublabel?: string
  icon: React.ElementType
  trend?: { value: number; positive: boolean }
}
```

### DataTable
Generic table with search.

```tsx
interface DataTableProps<T> {
  data: T[]
  columns: Array<{
    key: keyof T | string
    label: string
    render?: (item: T) => React.ReactNode
  }>
  onRowAction?: (id: string, action: string) => void
  actions?: string[]
}
```

### RatingStars
Star rating display (1-5).

```tsx
interface RatingStarsProps {
  rating: number
}
```

## Styling Notes

- Tab pills: Same style as mentor dashboard
- Status badges:
  - Active: `bg-neutral-900 text-white`
  - Draft: `bg-amber-100 text-amber-700`
  - Inactive/Archived: `bg-stone-100 text-stone-600`
- Tables: Hover row highlight, zebra striping optional
- CTC format: Indian Rupees (INR) with Intl.NumberFormat

## Reference Implementation

See `sections/admin-console/components/` for complete code.

## Sample Data

Use `sections/admin-console/sample-data.json` for development.

## Acceptance Criteria

See `sections/admin-console/tests.md` for full test specifications.

Key tests:
- [ ] Tab navigation works correctly
- [ ] Overview metrics display correct values
- [ ] Tables render with proper columns
- [ ] Status badges show correct colors
- [ ] Rating stars fill correctly
- [ ] CTC formats as currency
- [ ] Export button is functional
