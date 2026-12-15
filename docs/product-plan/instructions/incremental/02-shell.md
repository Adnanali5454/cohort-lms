# Milestone 2: Application Shell

## Overview
Build the navigation shell that wraps all sections.

## Specification

### Layout Pattern
- **Desktop (1024px+)**: Fixed 256px sidebar, content fills remaining space
- **Tablet (768px-1023px)**: Collapsible sidebar with toggle
- **Mobile (<768px)**: Hamburger menu, sidebar slides in as overlay

### Navigation Structure
- Search button at top
- Main navigation items:
  - Learner Experience → `/learner`
  - Mentor Dashboard → `/mentor`
  - Admin Console → `/admin`
  - Organization Settings → `/settings`
  - AI Assistant → `/assistant`
- Notifications bell (with badge count)
- Help & Support link
- User menu at bottom

### User Menu
- Avatar (or initials fallback)
- User name
- Role badge
- Dropdown with Sign out action

## Components

### AppShell
Main wrapper component.

```tsx
interface AppShellProps {
  children: React.ReactNode
  navigationItems?: NavItem[]
  activeHref?: string
  user: {
    name: string
    email?: string
    role?: 'learner' | 'mentor' | 'admin' | 'super_admin'
    avatarUrl?: string
  }
  orgName?: string
  orgLogo?: string
  notificationCount?: number
  onNavigate?: (href: string) => void
  onSearch?: () => void
  onNotificationsClick?: () => void
  onHelpClick?: () => void
  onLogout?: () => void
}
```

### MainNav
Navigation list component.

```tsx
interface NavItem {
  label: string
  href: string
  icon: React.ReactNode
  isActive?: boolean
  badge?: number
}

interface MainNavProps {
  items: NavItem[]
  onNavigate?: (href: string) => void
  onSearch?: () => void
  notificationCount?: number
  onNotificationsClick?: () => void
  onHelpClick?: () => void
}
```

### UserMenu
User profile dropdown.

```tsx
interface UserMenuProps {
  user: {
    name: string
    email?: string
    role?: 'learner' | 'mentor' | 'admin' | 'super_admin'
    avatarUrl?: string
  }
  onLogout?: () => void
}
```

## Implementation Notes

- Icons: Use lucide-react
  - `GraduationCap` for Learner
  - `Users` for Mentor
  - `Settings2` for Admin
  - `Building2` for Organization
  - `Bot` for AI Assistant
  - `Bell` for Notifications
  - `HelpCircle` for Help
  - `LogOut` for Sign out
  - `Menu` / `X` for mobile toggle

- Mobile sidebar: Use `fixed` positioning with `z-50`, backdrop with `z-40`
- Transition: `transition-transform duration-200`
- Active nav item: `bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900`

## Reference Implementation

See `shell/components/` for complete code.

## Acceptance Criteria

- [ ] Sidebar displays correctly on desktop
- [ ] Mobile hamburger menu works
- [ ] Navigation items highlight when active
- [ ] User menu dropdown opens/closes
- [ ] Notification badge displays count
- [ ] Dark mode styling is correct
