# Learner Experience - Test Specifications

## Unit Tests

### ProgressRing Component
- [ ] Renders with correct percentage display
- [ ] SVG circle has correct stroke-dashoffset for given percentage
- [ ] 0% shows empty ring
- [ ] 100% shows full ring
- [ ] Handles percentage values outside 0-100 gracefully

### StatCard Component
- [ ] Displays label text correctly
- [ ] Displays value correctly
- [ ] Renders icon component
- [ ] Shows trend text when provided
- [ ] Hides trend when not provided

### ModuleAccordion Component
- [ ] Shows module title
- [ ] Shows completion count (e.g., "3/6 completed")
- [ ] Displays checkmark icon when module is completed
- [ ] Displays empty circle when module is not completed
- [ ] Expands/collapses on click
- [ ] Completed modules start collapsed
- [ ] Incomplete modules start expanded
- [ ] Content items show correct icons based on type
- [ ] Locked content shows lock icon
- [ ] Completed content shows checkmark icon
- [ ] Completed content has line-through text
- [ ] Locked content is not clickable (disabled)
- [ ] Calls onViewContent with contentId when clicking unlocked content

### LearnerDashboard Component
- [ ] Renders welcome header with user's first name
- [ ] Shows course title and cohort name
- [ ] Displays progress ring with correct percentage
- [ ] Shows all 4 stat cards with correct values
- [ ] Renders all modules
- [ ] Shows upcoming session card when session exists
- [ ] Hides upcoming session card when no session
- [ ] Shows pending assignments with due dates
- [ ] Shows pending assessments with question count
- [ ] Displays "No pending tasks" when none exist
- [ ] Shows announcements with unread badge count
- [ ] Unread announcements have dot indicator
- [ ] Shows certificate section when certificate exists
- [ ] Hides certificate section when no certificate

## Integration Tests

### User Flow: View Progress
1. [ ] User sees their overall completion percentage
2. [ ] Progress ring animates on load
3. [ ] Stats update when progress data changes

### User Flow: Browse Content
1. [ ] User can expand a module to see content
2. [ ] User can collapse a module
3. [ ] Clicking content item triggers onViewContent
4. [ ] Cannot click locked content

### User Flow: Join Session
1. [ ] Session card shows session details
2. [ ] Join button is visible
3. [ ] Clicking Join triggers onJoinSession
4. [ ] Session time is formatted correctly

### User Flow: Submit Assignment
1. [ ] Pending assignments are visible
2. [ ] Due date shows relative time (e.g., "2 days")
3. [ ] Overdue assignments show "Overdue"
4. [ ] Submit button triggers onSubmitAssignment

### User Flow: Read Announcements
1. [ ] Unread count badge is accurate
2. [ ] Unread announcements are visually distinct
3. [ ] Clicking announcement triggers onMarkAnnouncementRead
4. [ ] Max 3 announcements shown

## Accessibility Tests

- [ ] All interactive elements are focusable
- [ ] Keyboard navigation works (Tab, Enter, Space)
- [ ] ARIA labels on icon buttons
- [ ] Color contrast meets WCAG AA
- [ ] Progress ring has accessible text alternative

## Responsive Tests

- [ ] Desktop: Two-column layout
- [ ] Mobile: Single-column stack
- [ ] Progress section wraps nicely on small screens
- [ ] Module accordions are touch-friendly
