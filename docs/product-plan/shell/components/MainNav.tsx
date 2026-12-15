import {
  Search,
  GraduationCap,
  Users,
  Settings2,
  Building2,
  Bot,
  Bell,
  HelpCircle,
} from 'lucide-react'

export interface NavItem {
  label: string
  href: string
  icon: React.ReactNode
  isActive?: boolean
  badge?: number
}

export interface MainNavProps {
  items: NavItem[]
  onNavigate?: (href: string) => void
  onSearch?: () => void
  notificationCount?: number
  onNotificationsClick?: () => void
  onHelpClick?: () => void
}

export function MainNav({
  items,
  onNavigate,
  onSearch,
  notificationCount = 0,
  onNotificationsClick,
  onHelpClick,
}: MainNavProps) {
  return (
    <nav className="flex flex-1 flex-col gap-1">
      {/* Search */}
      <button
        onClick={onSearch}
        className="mb-2 flex items-center gap-3 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-500 transition-colors hover:border-stone-300 hover:bg-stone-100 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-400 dark:hover:border-stone-700 dark:hover:bg-stone-800"
      >
        <Search className="h-4 w-4" />
        <span>Search...</span>
        <kbd className="ml-auto hidden rounded bg-stone-200 px-1.5 py-0.5 text-xs font-medium text-stone-500 dark:bg-stone-800 dark:text-stone-400 sm:inline-block">
          /
        </kbd>
      </button>

      {/* Main Navigation Items */}
      <div className="flex flex-col gap-1">
        {items.map((item) => (
          <button
            key={item.href}
            onClick={() => onNavigate?.(item.href)}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              item.isActive
                ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                : 'text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.badge !== undefined && item.badge > 0 && (
              <span className="ml-auto rounded-full bg-neutral-200 px-2 py-0.5 text-xs font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Utility Items */}
      <div className="flex flex-col gap-1 border-t border-stone-200 pt-2 dark:border-stone-800">
        <button
          onClick={onNotificationsClick}
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
        >
          <Bell className="h-5 w-5" />
          <span>Notifications</span>
          {notificationCount > 0 && (
            <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-neutral-900 px-1.5 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-900">
              {notificationCount > 99 ? '99+' : notificationCount}
            </span>
          )}
        </button>
        <button
          onClick={onHelpClick}
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
        >
          <HelpCircle className="h-5 w-5" />
          <span>Help & Support</span>
        </button>
      </div>
    </nav>
  )
}

// Default navigation items factory
export function createDefaultNavItems(activeHref?: string): NavItem[] {
  return [
    {
      label: 'Learner Experience',
      href: '/learner',
      icon: <GraduationCap className="h-5 w-5" />,
      isActive: activeHref === '/learner',
    },
    {
      label: 'Mentor Dashboard',
      href: '/mentor',
      icon: <Users className="h-5 w-5" />,
      isActive: activeHref === '/mentor',
    },
    {
      label: 'Admin Console',
      href: '/admin',
      icon: <Settings2 className="h-5 w-5" />,
      isActive: activeHref === '/admin',
    },
    {
      label: 'Organization Settings',
      href: '/settings',
      icon: <Building2 className="h-5 w-5" />,
      isActive: activeHref === '/settings',
    },
    {
      label: 'AI Assistant',
      href: '/assistant',
      icon: <Bot className="h-5 w-5" />,
      isActive: activeHref === '/assistant',
    },
  ]
}
