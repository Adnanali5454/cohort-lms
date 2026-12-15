# Cohort LMS - Complete Implementation Instructions

This document contains all milestones for implementing Cohort LMS.

---

## Milestone 1: Foundation

### Project Setup

1. Create a new React project with TypeScript
2. Install dependencies:
   - tailwindcss (v4)
   - lucide-react
   - @fontsource/inter or Google Fonts

3. Configure Tailwind CSS v4 in your CSS:
```css
@import "tailwindcss";

@custom-variant dark (&:is(.dark *));
```

### Design System

**Colors (Tailwind built-in):**
- Primary: `neutral-*` (monochromatic for actions)
- Secondary: `zinc-*` (supporting elements)
- Neutral: `gray-*` (backgrounds, borders)
- Semantic: `green-*`, `red-*`, `amber-*` for status

**Typography:**
- Heading: Inter
- Body: Inter
- Monospace: JetBrains Mono

**Add Google Fonts to your HTML head:**
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
```

**CSS tokens:**
```css
:root {
  --font-heading: 'Inter', system-ui, sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
}
```

### Data Model

See `data-model/README.md` for entity descriptions and `data-model/types.ts` for TypeScript interfaces.

---

## Milestone 2: Application Shell

### Overview
The shell provides consistent navigation across all sections with a sidebar pattern.

### Layout
- Sidebar: 256px fixed width on desktop
- Content area fills remaining space
- Mobile: Hamburger menu with slide-in overlay

### Components

**AppShell** - Main layout wrapper
- Props: children, navigationItems, activeHref, user, orgName, orgLogo, callbacks
- Contains sidebar and main content area
- Handles mobile responsive behavior

**MainNav** - Navigation component
- Search button at top
- Navigation items with icons and active state
- Notifications and Help links at bottom

**UserMenu** - User profile dropdown
- Shows avatar (or initials), name, role
- Logout action in dropdown

See `shell/components/` for complete implementations.

---

## Milestone 3: Learner Experience

### Overview
The primary interface for enrolled learners to access courses, track progress, join sessions, and complete assignments.

### Screens
- Dashboard with progress ring, stats, and tasks
- Course content with collapsible modules
- Assignment submission
- Assessment interface

### Key Components
- **LearnerDashboard** - Main dashboard view
- **ProgressRing** - Circular progress indicator
- **StatCard** - Metric display card
- **ModuleAccordion** - Expandable module with content list

### User Flows
1. View progress summary
2. Browse and complete course content
3. Join live sessions
4. Submit assignments
5. Take assessments
6. Download certificate

See `sections/learner-experience/` for types, sample data, and components.

---

## Milestone 4: Mentor Dashboard

### Overview
Instructor command center for managing cohorts, sessions, and submissions.

### Screens
- Cohort list with metrics
- Cohort detail with tabs (Learners, Sessions, Assignments, Announcements)
- Submission grading interface

### Key Components
- **MentorDashboard** - Main view with cohort switching
- **CohortCard** - Summary card for each cohort
- **LearnerRow** - Learner list item with status
- **SessionCard** - Session management card
- **SubmissionCard** - Assignment review card

### User Flows
1. Select cohort to manage
2. View learner progress and status
3. Schedule and conduct sessions
4. Review and grade submissions
5. Post announcements

See `sections/mentor-dashboard/` for types, sample data, and components.

---

## Milestone 5: Admin Console

### Overview
Organization-level management for users, courses, cohorts, and analytics.

### Screens
- Overview dashboard with metrics
- User management table
- Course management
- Cohort management
- Feedback viewer
- Placement tracking

### Key Components
- **AdminConsole** - Tabbed interface
- **MetricCard** - Dashboard metric display
- **DataTable** - Reusable table with search
- **RatingStars** - Star rating display

### User Flows
1. View organization metrics
2. Create and manage users
3. Create and configure courses
4. Set up cohorts with mentors
5. View feedback and placements
6. Export reports

See `sections/admin-console/` for types, sample data, and components.

---

## Milestone 6: Organization Settings

### Overview
Tenant configuration for branding, certificates, integrations, and features.

### Screens
- Branding settings (logo, colors, domain)
- Certificate template editor
- Integration connections
- Feature flag toggles
- Billing information

### Key Components
- **OrganizationSettings** - Settings page with sections
- **SettingsSection** - Grouped settings container
- **IntegrationCard** - Integration status and connect/disconnect
- **FeatureToggle** - Toggle switch for features

### User Flows
1. Upload logo and set brand colors
2. Configure certificate template
3. Connect Zoom/Meet integrations
4. Enable/disable features
5. View billing status

See `sections/organization-settings/` for types, sample data, and components.

---

## Milestone 7: AI Assistant

### Overview
Intelligent chatbot for learner support and course queries.

### Screens
- Chat interface with message history
- Conversation sidebar
- Suggested questions

### Key Components
- **AIAssistant** - Full chat interface
- **MessageBubble** - User/assistant message display
- **TypingIndicator** - Animated typing dots
- **SuggestedQuestionChip** - Quick action button
- **ConversationItem** - Conversation list item

### User Flows
1. Start new conversation
2. Ask questions about course
3. View suggested questions
4. Browse conversation history
5. Escalate to human support

See `sections/ai-assistant/` for types, sample data, and components.

---

## Implementation Notes

### Dark Mode
All components support dark mode using Tailwind's `dark:` variants. Toggle dark mode by adding/removing the `dark` class on the `<html>` element.

### Responsive Design
- Desktop: 1024px+ - Full sidebar visible
- Tablet: 768px-1023px - Collapsible sidebar
- Mobile: <768px - Hamburger menu with overlay

### Props Pattern
All section components receive data and callbacks via props:
```tsx
interface SectionProps {
  // Data
  currentUser: User
  items: Item[]

  // Callbacks
  onAction?: (id: string) => void
}
```

### File Organization
```
src/
├── components/
│   └── shell/
│       ├── AppShell.tsx
│       ├── MainNav.tsx
│       └── UserMenu.tsx
├── sections/
│   └── [section-name]/
│       ├── components/
│       │   └── [Component].tsx
│       └── types.ts
└── types/
    └── data-model.ts
```

### Testing
Each section includes a `tests.md` file with TDD specifications. Follow these to ensure proper implementation.
