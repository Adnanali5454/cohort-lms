# Application Shell

## Overview
The Cohort LMS shell provides a consistent navigation experience across all sections. It uses a sidebar navigation pattern with role-aware menu items, global search, notifications, and a user menu at the bottom.

## Navigation Structure
- **Search** — Global search at top of sidebar
- **Learner Experience** → `/learner`
- **Mentor Dashboard** → `/mentor`
- **Admin Console** → `/admin`
- **Organization Settings** → `/settings`
- **AI Assistant** → `/assistant`
- **Notifications** — Bell icon for alerts
- **Help & Support** — Link to documentation/support

## User Menu
Located at the bottom of the sidebar. Contains:
- User avatar (initials fallback if no image)
- User name
- Role badge (Learner, Mentor, Admin)
- Logout action

## Layout Pattern
Sidebar navigation with fixed width on desktop:
- Sidebar: 256px width (w-64)
- Content area: Fills remaining space
- Background: Clean white/dark with subtle borders

## Responsive Behavior
- **Desktop (1024px+):** Fixed sidebar always visible, content beside it
- **Tablet (768px-1023px):** Collapsible sidebar with toggle button in header
- **Mobile (<768px):** Hamburger menu in header, sidebar slides in as overlay with backdrop

## Design Notes
- Monochromatic palette: neutral for primary actions, zinc for secondary, gray for backgrounds
- Inter font throughout
- Shadcn-inspired styling: clean 1px borders, subtle shadows, crisp hover states
- Icons from lucide-react
- Supports light and dark mode via Tailwind `dark:` variants
- Navigation items show active state with background highlight
- Role-based visibility: different users may see different nav items

## Components

- `AppShell` - Main layout wrapper
- `MainNav` - Navigation component with search and utility items
- `UserMenu` - User profile dropdown
