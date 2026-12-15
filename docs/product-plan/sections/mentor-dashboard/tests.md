# Mentor Dashboard - Test Specifications

## Unit Tests

### CohortCard Component
- [ ] Displays cohort name
- [ ] Displays course name
- [ ] Shows correct status badge with appropriate color
- [ ] Shows learner count
- [ ] Shows average progress percentage
- [ ] Shows average attendance percentage
- [ ] Shows pending submissions count
- [ ] Displays date range correctly
- [ ] Triggers onSelect when clicked

### LearnerRow Component
- [ ] Displays learner avatar with initials
- [ ] Shows learner name and email
- [ ] Shows progress percentage
- [ ] Shows attendance percentage
- [ ] "Ahead" status shows green indicator
- [ ] "On Track" status shows neutral indicator
- [ ] "At Risk" status shows red indicator
- [ ] Triggers onView when clicked

### SessionCard Component
- [ ] Displays session title
- [ ] Shows formatted date and time
- [ ] Shows duration when available
- [ ] Upcoming sessions show "Start" button when link exists
- [ ] Upcoming sessions show "Add Link" button when no link
- [ ] Completed sessions show attendee count
- [ ] Triggers onStart correctly
- [ ] Triggers onEdit correctly

### SubmissionCard Component
- [ ] Shows assignment title
- [ ] Shows learner name
- [ ] Shows submission date
- [ ] Shows link to view submission
- [ ] Pending submissions show "Grade" button
- [ ] Graded submissions show score
- [ ] Triggers onGrade correctly

### MentorDashboard Component (Cohort List View)
- [ ] Renders when no cohort selected
- [ ] Shows page title
- [ ] Displays quick stats cards
- [ ] Shows correct active cohort count
- [ ] Shows correct pending review count
- [ ] Shows correct upcoming session count
- [ ] Renders all cohort cards

### MentorDashboard Component (Cohort Detail View)
- [ ] Renders when cohort is selected
- [ ] Shows back button
- [ ] Displays cohort name and course
- [ ] Shows "Schedule Session" button
- [ ] Renders analytics cards when available
- [ ] Tab navigation works correctly
- [ ] Learners tab shows learner list
- [ ] Sessions tab shows session list
- [ ] Assignments tab shows submissions
- [ ] Announcements tab shows announcements
- [ ] "Post New Announcement" button is visible

## Integration Tests

### User Flow: Navigate Cohorts
1. [ ] User sees cohort list on load
2. [ ] Clicking cohort card opens detail view
3. [ ] Back button returns to list
4. [ ] Selected cohort is cleared on back

### User Flow: View Learners
1. [ ] Switch to Learners tab
2. [ ] All learners display with correct data
3. [ ] At-risk learners are visually distinct
4. [ ] Clicking learner triggers callback

### User Flow: Manage Sessions
1. [ ] Switch to Sessions tab
2. [ ] Sessions sorted by date
3. [ ] Start button opens meeting link
4. [ ] Add Link button triggers edit

### User Flow: Grade Submissions
1. [ ] Switch to Assignments tab
2. [ ] Pending submissions are visible
3. [ ] Grade button triggers callback
4. [ ] Empty state shows "No submissions"

### User Flow: Post Announcement
1. [ ] Switch to Announcements tab
2. [ ] Existing announcements display
3. [ ] "Post New" button triggers callback
4. [ ] Announcements sorted by date

## Accessibility Tests

- [ ] All tabs are keyboard navigable
- [ ] ARIA attributes on tab panel
- [ ] Status badges have accessible text
- [ ] Back button is focusable

## Responsive Tests

- [ ] Cohort grid is 2 columns on desktop, 1 on mobile
- [ ] Tab bar doesn't overflow
- [ ] Learner rows stack properly on mobile
