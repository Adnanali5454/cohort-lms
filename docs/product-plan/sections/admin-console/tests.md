# Admin Console - Test Specifications

## Unit Tests

### MetricCard Component
- [ ] Displays label text
- [ ] Displays value (string or number)
- [ ] Displays sublabel when provided
- [ ] Shows icon correctly
- [ ] Shows positive trend with green color and up arrow
- [ ] Shows negative trend with red color and down arrow
- [ ] Does not show trend section when not provided

### DataTable Component
- [ ] Renders search input
- [ ] Search input updates on user typing
- [ ] Renders all column headers
- [ ] Renders all data rows
- [ ] Custom render functions apply correctly
- [ ] Shows action button when actions provided
- [ ] Does not show action column when no actions
- [ ] Hover state applies to rows

### RatingStars Component
- [ ] Renders 5 stars
- [ ] Fills correct number of stars based on rating
- [ ] Empty stars have correct styling
- [ ] Works with 0 rating (all empty)
- [ ] Works with 5 rating (all filled)

### AdminConsole Component (Overview Tab)
- [ ] Renders by default on overview tab
- [ ] Shows page title "Admin Console"
- [ ] Shows export report button
- [ ] Displays 4 metric cards (Users, Courses, Cohorts, Placements)
- [ ] Displays 4 completion metric cards
- [ ] Shows recent feedback section
- [ ] Shows recent placements section
- [ ] Feedback cards show user name and rating
- [ ] Placement cards show user name, role, company, and CTC

### AdminConsole Component (Users Tab)
- [ ] Tab switches correctly on click
- [ ] Shows "Add User" button
- [ ] Triggers onCreateUser when Add User clicked
- [ ] Displays user data table
- [ ] Shows user name, email, role, and status columns
- [ ] Role displays as styled badge
- [ ] Active status shows green badge
- [ ] Inactive status shows neutral badge
- [ ] Action menu button is visible

### AdminConsole Component (Courses Tab)
- [ ] Tab switches correctly on click
- [ ] Shows "Create Course" button
- [ ] Triggers onCreateCourse when button clicked
- [ ] Displays course data table
- [ ] Shows title, duration, type, status columns
- [ ] Shows cohorts and learners counts
- [ ] Status badges have correct colors

### AdminConsole Component (Cohorts Tab)
- [ ] Tab switches correctly on click
- [ ] Shows "Create Cohort" button
- [ ] Triggers onCreateCohort when button clicked
- [ ] Displays cohort data table
- [ ] Shows name, course, mentor columns
- [ ] Shows learner count as "X/Y" format
- [ ] Shows progress as percentage

### AdminConsole Component (Feedback Tab)
- [ ] Tab switches correctly on click
- [ ] Displays all feedback items
- [ ] Shows user name and course/session name
- [ ] Shows rating stars
- [ ] Shows NPS score
- [ ] Shows comment text
- [ ] Shows formatted date

### AdminConsole Component (Placements Tab)
- [ ] Tab switches correctly on click
- [ ] Shows "Add Placement" button
- [ ] Triggers onAddPlacement when button clicked
- [ ] Displays placement data table
- [ ] Shows learner, course, company, role columns
- [ ] Shows CTC in INR currency format
- [ ] Shows formatted date

## Integration Tests

### User Flow: Navigate Tabs
1. [ ] User sees Overview tab on load
2. [ ] Clicking Users tab switches view
3. [ ] Clicking Courses tab switches view
4. [ ] Clicking Cohorts tab switches view
5. [ ] Clicking Feedback tab switches view
6. [ ] Clicking Placements tab switches view
7. [ ] Active tab is visually highlighted

### User Flow: Manage Users
1. [ ] Navigate to Users tab
2. [ ] Click Add User button
3. [ ] onCreateUser callback is triggered
4. [ ] Search field filters user list
5. [ ] Action button opens menu options

### User Flow: Create Course
1. [ ] Navigate to Courses tab
2. [ ] Click Create Course button
3. [ ] onCreateCourse callback is triggered

### User Flow: Create Cohort
1. [ ] Navigate to Cohorts tab
2. [ ] Click Create Cohort button
3. [ ] onCreateCohort callback is triggered
4. [ ] Click View action on cohort row
5. [ ] onViewCohort callback is triggered

### User Flow: Export Report
1. [ ] Click Export Report button in header
2. [ ] onExportReport callback is triggered with 'all' and 'csv'

## Accessibility Tests

- [ ] All tabs are keyboard navigable
- [ ] Tab panel has correct ARIA role
- [ ] Status badges have accessible text
- [ ] Table has proper header associations
- [ ] Search input has accessible label
- [ ] Action buttons are focusable

## Responsive Tests

- [ ] Metric cards stack on mobile (1 column)
- [ ] Metric cards show 2 columns on tablet
- [ ] Metric cards show 4 columns on desktop
- [ ] Tab bar scrolls horizontally on mobile
- [ ] Data tables scroll horizontally on mobile
- [ ] Recent activity sections stack on mobile

## Empty State Tests

- [ ] Users tab shows empty state when no users
- [ ] Courses tab shows empty state when no courses
- [ ] Cohorts tab shows empty state when no cohorts
- [ ] Feedback tab shows empty state when no feedback
- [ ] Placements tab shows empty state when no placements
