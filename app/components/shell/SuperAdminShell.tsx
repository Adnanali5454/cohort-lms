"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { NotificationPanel } from "./NotificationPanel";
import { HelpModal, SearchModal } from "../modals";
import {
  Building2,
  Users,
  BarChart3,
  Settings,
  Shield,
  Menu,
  X,
  LogOut,
  ChevronDown,
  Bell,
  FileText,
  HelpCircle,
  LayoutDashboard,
} from "lucide-react";
import { DarkModeToggle } from "@/app/components/DarkModeToggle";

interface SuperAdminShellProps {
  children: React.ReactNode;
  user: {
    name: string;
    email: string;
    avatarUrl: string | null;
  };
}

const navItems = [
  { href: "/superadmin", label: "Dashboard", icon: LayoutDashboard },
  // Platform
  { href: "/superadmin/organizations", label: "Organizations", icon: Building2, section: "Platform" },
  { href: "/superadmin/users", label: "All Users", icon: Users, section: "Platform" },
  { href: "/superadmin/analytics", label: "Analytics", icon: BarChart3, section: "Platform" },
  // System
  { href: "/superadmin/settings", label: "Settings", icon: Settings, section: "System" },
  { href: "/superadmin/security", label: "Security", icon: Shield, section: "System" },
  { href: "/superadmin/logs", label: "Audit Logs", icon: FileText, section: "System" },
];

const navEntries = navItems.map((item, index) => {
  const previousItem = index > 0 ? navItems[index - 1] : undefined;
  const showHeader = Boolean(item.section && item.section !== previousItem?.section);
  const hasPreviousSection = navItems
    .slice(0, index)
    .some((navItem) => navItem.section !== undefined);
  const headerMt = !hasPreviousSection && showHeader ? "mt-2" : "mt-4";

  return { item, showHeader, headerMt };
});

export function SuperAdminShell({ children, user }: SuperAdminShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const router = useRouter();
  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  // Cmd+K / Ctrl+K / "/" keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
      if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target instanceof HTMLSelectElement) &&
        !(e.target as HTMLElement)?.isContentEditable
      ) {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    fetch("/api/notifications?limit=1")
      .then((res) => res.json())
      .then((data) => {
        setNotificationCount(data.data?.unreadCount ?? 0);
      })
      .catch(() => {});
  }, []);

  const handleNotificationCountChange = useCallback((count: number) => {
    setNotificationCount(count);
  }, []);

  const handleSignOut = async () => {
    await signOut({ callbackUrl: "/login" });
  };

  return (
    <div className="flex h-screen bg-stone-100 dark:bg-stone-950">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 transform bg-stone-900 transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center justify-between border-b border-stone-800 px-6">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600">
                <Shield className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg font-semibold text-white">
                LMS Admin
              </span>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-stone-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4">
            <div className="flex flex-col gap-0.5">
              {navEntries.map(({ item, showHeader, headerMt }) => {
                const isActive = pathname === item.href ||
                  (item.href !== "/superadmin" && pathname.startsWith(item.href));
                const Icon = item.icon;

                return (
                  <div key={item.href}>
                    {showHeader && (
                      <p className={`mb-1 ${headerMt} px-3 text-[11px] font-semibold uppercase tracking-wider text-stone-500`}>
                        {item.section}
                      </p>
                    )}
                    <Link
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-stone-800 text-white"
                          : "text-stone-400 hover:bg-stone-800 hover:text-white"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      {item.label}
                    </Link>
                  </div>
                );
              })}
            </div>
          </nav>

          {/* Utility Items */}
          <div className="border-t border-stone-800 p-3">
            <button
              onClick={() => {
                setIsHelpOpen(true);
                setSidebarOpen(false);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-stone-400 transition-colors hover:bg-stone-800 hover:text-white"
            >
              <HelpCircle className="h-5 w-5" />
              <span>Help & Support</span>
            </button>
          </div>

          {/* Super Admin Badge */}
          <div className="border-t border-stone-800 p-4">
            <div className="flex items-center gap-2 rounded-lg bg-red-900/30 px-3 py-2">
              <Shield className="h-4 w-4 text-red-400" />
              <span className="text-xs font-medium text-red-400">
                Super Admin Mode
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Backdrop for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex h-16 items-center justify-between border-b border-stone-200 bg-white px-4 dark:border-stone-800 dark:bg-stone-900">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white"
          >
            <Menu className="h-6 w-6" />
          </button>

          <div className="hidden lg:block">
            <h1 className="text-lg font-semibold text-stone-900 dark:text-white">
              Platform Administration
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {/* Dark mode toggle */}
            <DarkModeToggle />

            {/* Notifications */}
            <button
              onClick={() => setNotificationPanelOpen(true)}
              className="relative rounded-lg p-2 text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
            >
              <Bell className="h-5 w-5" />
              {notificationCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-medium text-white">
                  {notificationCount > 99 ? "99+" : notificationCount}
                </span>
              )}
            </button>

            {/* User menu */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-white">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="h-8 w-8 rounded-full"
                    />
                  ) : (
                    <span className="text-sm font-medium">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="hidden text-left md:block">
                  <p className="text-sm font-medium text-stone-900 dark:text-white">
                    {user.name}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Super Admin
                  </p>
                </div>
                <ChevronDown className="h-4 w-4 text-stone-400" />
              </button>

              {userMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setUserMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-50 mt-2 w-48 rounded-lg border border-stone-200 bg-white py-1 shadow-lg dark:border-stone-700 dark:bg-stone-800">
                    <div className="border-b border-stone-200 px-4 py-2 dark:border-stone-700">
                      <p className="text-sm font-medium text-stone-900 dark:text-white">
                        {user.name}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        {user.email}
                      </p>
                    </div>
                    <button
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-stone-100 dark:hover:bg-stone-700"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto p-6">{children}</main>
      </div>

      <NotificationPanel
        isOpen={notificationPanelOpen}
        onClose={() => setNotificationPanelOpen(false)}
        onCountChange={handleNotificationCountChange}
      />
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={(href) => router.push(href)}
      />
      <HelpModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
      />
    </div>
  );
}
