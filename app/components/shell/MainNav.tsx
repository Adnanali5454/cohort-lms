"use client";

import { useState, useEffect } from "react";
import {
  Search,
  GraduationCap,
  Users,
  Bell,
  HelpCircle,
  Home,
  BookOpen,
  UsersRound,
  ClipboardList,
  FileQuestion,
  Award,
  LayoutDashboard,
  FileText,
  Calendar,
  CalendarDays,
  TrendingUp,
  Megaphone,
  UserCog,
  UserCheck,
  MessageSquare,
  BarChart3,
  Briefcase,
  Settings,
  CreditCard,
  Video,
  Film,
  ListChecks,
  Gift,
  Library,
} from "lucide-react";
import type { UserRole } from "@prisma/client";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  isActive?: boolean;
  badge?: number;
  roles: UserRole[]; // Which roles can see this item
  section?: string; // Optional section grouping header
  /**
   * Visual emphasis for promotional items (e.g., "Refer & Earn"). When set,
   * the renderer swaps the neutral pill for a gradient row + accent icon so
   * the item stands out from the rest of the nav.
   */
  accent?: "gift";
  /** Short pill on the right side (e.g., "EARN"). Only rendered when set. */
  accentPill?: string;
}

export interface MainNavProps {
  items: NavItem[];
  userRole?: UserRole;
  onNavigate?: (href: string) => void;
  onSearch?: () => void;
  notificationCount?: number;
  onNotificationsClick?: () => void;
  onHelpClick?: () => void;
}

export function MainNav({
  items,
  userRole,
  onNavigate,
  onSearch,
  notificationCount = 0,
  onNotificationsClick,
  onHelpClick,
}: MainNavProps) {
  // Filter items based on user role
  const visibleItems = userRole
    ? items.filter((item) => item.roles.includes(userRole))
    : items;
  const visibleNavEntries = visibleItems.map((item, index) => {
    const previousItem = index > 0 ? visibleItems[index - 1] : undefined;
    const showHeader = Boolean(item.section && item.section !== previousItem?.section);
    const hasPreviousSection = visibleItems
      .slice(0, index)
      .some((navItem) => navItem.section !== undefined);
    const headerMt = !hasPreviousSection && showHeader ? "mt-2" : "mt-4";

    return { item, showHeader, headerMt };
  });

  const [isMac, setIsMac] = useState(false);
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setIsMac(navigator.platform?.toUpperCase().includes("MAC") ?? false);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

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
          {isMac ? "⌘K" : "Ctrl+K"}
        </kbd>
      </button>

      {/* Main Navigation Items — grouped by section */}
      <div className="flex flex-col gap-0.5">
        {visibleNavEntries.map(({ item, showHeader, headerMt }) => (
          <div key={item.href}>
            {showHeader && (
              <p className={`mb-1 ${headerMt} px-3 text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500`}>
                {item.section}
              </p>
            )}
            {item.accent === "gift" ? (
              // Promotional row — gradient surface, animated shimmer on hover,
              // accent icon, and an optional pill ("EARN") on the right.
              // Stands out vs. the neutral nav pills around it.
              <button
                onClick={() => onNavigate?.(item.href)}
                className={`group relative flex w-full items-center gap-3 overflow-hidden rounded-lg px-3 py-2 text-sm font-semibold transition-all ${
                  item.isActive
                    ? "bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-md shadow-rose-500/30"
                    : "border border-rose-200/70 bg-gradient-to-r from-rose-50 via-amber-50 to-rose-50 text-rose-900 hover:border-rose-300 hover:shadow-md hover:shadow-rose-200/50 dark:border-rose-900/40 dark:from-rose-950/40 dark:via-amber-950/30 dark:to-rose-950/40 dark:text-rose-200 dark:hover:border-rose-800/60"
                }`}
              >
                {/* Subtle shimmer that sweeps on hover */}
                {!item.isActive && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-y-0 -left-full h-full w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-[400%] dark:via-white/10"
                  />
                )}
                <span
                  className={`relative grid h-6 w-6 place-items-center rounded-md ${
                    item.isActive
                      ? "bg-white/20 text-white"
                      : "bg-white text-rose-600 shadow-sm dark:bg-rose-950/60 dark:text-rose-300"
                  }`}
                >
                  {item.icon}
                </span>
                <span className="relative">{item.label}</span>
                <span
                  className={`relative ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${
                    item.isActive
                      ? "bg-white/20 text-white"
                      : "bg-rose-600 text-white shadow-sm dark:bg-rose-500"
                  }`}
                >
                  {item.accentPill ?? "NEW"}
                </span>
              </button>
            ) : (
              <button
                onClick={() => onNavigate?.(item.href)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${item.isActive
                  ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                  : "text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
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
            )}
          </div>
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
              {notificationCount > 99 ? "99+" : notificationCount}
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
  );
}

// Default navigation items factory with role-based access
export function createDefaultNavItems(activeHref?: string): NavItem[] {
  return [
    // === LEARNER NAVIGATION ===
    {
      label: "Dashboard",
      href: "/learner",
      icon: <Home className="h-5 w-5" />,
      isActive: activeHref === "/learner",
      roles: ["learner"],
    },

    // -- Learning --
    {
      label: "My Courses",
      href: "/learner/courses",
      icon: <BookOpen className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/learner/courses"),
      roles: ["learner"],
      section: "Learning",
    },
    {
      label: "My Cohorts",
      href: "/learner/cohorts",
      icon: <UsersRound className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/learner/cohorts"),
      roles: ["learner"],
      section: "Learning",
    },
    {
      label: "Sessions",
      href: "/learner/sessions",
      icon: <Video className="h-5 w-5" />,
      isActive: activeHref === "/learner/sessions" || (activeHref?.startsWith("/learner/sessions") && !activeHref?.includes("tab=recorded")),
      roles: ["learner"],
      section: "Learning",
    },
    {
      label: "Recorded Session",
      href: "/learner/sessions?tab=recorded",
      icon: <Film className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/learner/sessions") && activeHref?.includes("tab=recorded"),
      roles: ["learner"],
      section: "Learning",
    },
    {
      label: "Calendar",
      href: "/learner/calendar",
      icon: <CalendarDays className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/learner/calendar"),
      roles: ["learner"],
      section: "Learning",
    },

    // -- Work --
    {
      label: "Assignments",
      href: "/learner/assignments",
      icon: <ClipboardList className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/learner/assignments"),
      roles: ["learner"],
      section: "Work",
    },
    {
      label: "Assessments",
      href: "/learner/assessments",
      icon: <FileQuestion className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/learner/assessments"),
      roles: ["learner"],
      section: "Work",
    },

    // -- Progress --
    {
      label: "Certificates",
      href: "/learner/certificates",
      icon: <Award className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/learner/certificates"),
      roles: ["learner"],
      section: "Progress",
    },

    // -- Refer & Earn --
    {
      label: "Refer & Earn",
      href: "/learner/referrals",
      icon: <Gift className="h-4 w-4" />,
      isActive: activeHref?.startsWith("/learner/referrals"),
      roles: ["learner"],
      section: "Rewards",
      accent: "gift",
      accentPill: "EARN",
    },

    // -- Support --
    {
      label: "Assistant",
      href: "/assistant",
      icon: <MessageSquare className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/assistant"),
      roles: ["learner"],
      section: "Support",
    },
    // === MENTOR NAVIGATION ===
    {
      label: "Dashboard",
      href: "/mentor",
      icon: <LayoutDashboard className="h-5 w-5" />,
      isActive: activeHref === "/mentor",
      roles: ["mentor"],
    },

    // -- Teaching --
    {
      label: "My Cohorts",
      href: "/mentor/cohorts",
      icon: <Users className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/mentor/cohorts"),
      roles: ["mentor"],
      section: "Teaching",
    },
    {
      label: "Courses",
      href: "/mentor/courses",
      icon: <BookOpen className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/mentor/courses"),
      roles: ["mentor"],
      section: "Teaching",
    },
    {
      label: "Teaching Deck",
      href: "/mentor/teaching-deck",
      icon: <Library className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/mentor/teaching-deck"),
      roles: ["mentor"],
      section: "Teaching",
    },
    {
      label: "Sessions",
      href: "/mentor/sessions",
      icon: <Video className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/mentor/sessions"),
      roles: ["mentor"],
      section: "Teaching",
    },
    {
      label: "Calendar",
      href: "/mentor/calendar",
      icon: <CalendarDays className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/mentor/calendar"),
      roles: ["mentor"],
      section: "Teaching",
    },

    // -- Student Work --
    {
      label: "Assignments",
      href: "/mentor/assignments",
      icon: <FileText className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/mentor/assignments"),
      roles: ["mentor"],
      section: "Student Work",
    },
    {
      label: "Assessments",
      href: "/mentor/assessments",
      icon: <FileQuestion className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/mentor/assessments"),
      roles: ["mentor"],
      section: "Student Work",
    },
    {
      label: "Attendance",
      href: "/mentor/attendance",
      icon: <Calendar className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/mentor/attendance"),
      roles: ["mentor"],
      section: "Student Work",
    },

    // -- Insights --
    {
      label: "Learner Progress",
      href: "/mentor/learners",
      icon: <TrendingUp className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/mentor/learners"),
      roles: ["mentor"],
      section: "Insights",
    },
    {
      label: "Announcements",
      href: "/mentor/announcements",
      icon: <Megaphone className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/mentor/announcements"),
      roles: ["mentor"],
      section: "Insights",
    },
    {
      label: "Analytics",
      href: "/mentor/analytics",
      icon: <BarChart3 className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/mentor/analytics"),
      roles: ["mentor"],
      section: "Insights",
    },

    // -- AI Assistant --
    {
      label: "Learner Queries",
      href: "/mentor/learner-queries",
      icon: <MessageSquare className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/mentor/learner-queries"),
      roles: ["mentor"],
      section: "AI Assistant",
    },
    // === ADMIN NAVIGATION ===
    {
      label: "Dashboard",
      href: "/admin",
      icon: <LayoutDashboard className="h-5 w-5" />,
      isActive: activeHref === "/admin",
      roles: ["admin"],
    },

    // -- Management --
    {
      label: "Courses",
      href: "/admin/courses",
      icon: <BookOpen className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/courses"),
      roles: ["admin"],
      section: "Management",
    },
    {
      label: "Cohorts",
      href: "/admin/cohorts",
      icon: <GraduationCap className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/cohorts"),
      roles: ["admin"],
      section: "Management",
    },
    {
      label: "Teaching Deck",
      href: "/admin/teaching-deck",
      icon: <Library className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/teaching-deck"),
      roles: ["admin"],
      section: "Management",
    },
    {
      label: "Sessions",
      href: "/admin/sessions",
      icon: <Video className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/sessions"),
      roles: ["admin"],
      section: "Management",
    },
    {
      label: "Assignments",
      href: "/admin/assignments",
      icon: <FileText className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/assignments"),
      roles: ["admin"],
      section: "Management",
    },
    {
      label: "Assessments",
      href: "/admin/assessments",
      icon: <FileQuestion className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/assessments"),
      roles: ["admin"],
      section: "Management",
    },
    {
      label: "Attendance",
      href: "/admin/attendance",
      icon: <ListChecks className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/attendance"),
      roles: ["admin"],
      section: "Management",
    },

    // -- People --
    {
      label: "Users",
      href: "/admin/users",
      icon: <Users className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/users"),
      roles: ["admin"],
      section: "People",
    },
    {
      label: "Mentors",
      href: "/admin/mentors",
      icon: <UserCog className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/mentors"),
      roles: ["admin"],
      section: "People",
    },
    {
      label: "Learners",
      href: "/admin/learners",
      icon: <UserCheck className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/learners"),
      roles: ["admin"],
      section: "People",
    },
    {
      label: "Placements",
      href: "/admin/placements",
      icon: <Briefcase className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/placements"),
      roles: ["admin"],
      section: "People",
    },
    {
      label: "Referrals",
      href: "/admin/referrals",
      icon: <Gift className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/referrals"),
      roles: ["admin"],
      section: "People",
    },

    // -- Insights --
    {
      label: "Reports",
      href: "/admin/reports",
      icon: <BarChart3 className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/reports"),
      roles: ["admin"],
      section: "Insights",
    },
    {
      label: "Feedback",
      href: "/admin/feedback",
      icon: <MessageSquare className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/feedback"),
      roles: ["admin"],
      section: "Insights",
    },

    // -- AI Assistant --
    {
      label: "Learner Queries",
      href: "/admin/learner-queries",
      icon: <MessageSquare className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/learner-queries"),
      roles: ["admin"],
      section: "AI Assistant",
    },
    {
      label: "Knowledge Base",
      href: "/admin/ai-knowledge",
      icon: <BookOpen className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/ai-knowledge"),
      roles: ["admin"],
      section: "AI Assistant",
    },

    // -- Settings & Tools --
    {
      label: "Billing",
      href: "/admin/billing",
      icon: <CreditCard className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/billing"),
      roles: ["admin"],
      section: "Settings & Tools",
    },
    {
      label: "Settings",
      href: "/admin/settings",
      icon: <Settings className="h-5 w-5" />,
      isActive: activeHref?.startsWith("/admin/settings"),
      roles: ["admin"],
      section: "Settings & Tools",
    },
    // -- Switch View --
    {
      label: "Mentor View",
      href: "/mentor",
      icon: <UserCog className="h-5 w-5" />,
      isActive: false,
      roles: ["admin"],
      section: "Switch View",
    },
    {
      label: "Learner View",
      href: "/learner",
      icon: <GraduationCap className="h-5 w-5" />,
      isActive: false,
      roles: ["admin"],
      section: "Switch View",
    },
  ];
}
