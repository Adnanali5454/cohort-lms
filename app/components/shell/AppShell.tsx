"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import { MainNav, NavItem, createDefaultNavItems } from "./MainNav";
import { UserMenu, UserMenuProps } from "./UserMenu";
import type { UserRole } from "@prisma/client";

export interface AppShellProps {
  children: React.ReactNode;
  navigationItems?: NavItem[];
  activeHref?: string;
  user: UserMenuProps["user"] & { role: UserRole };
  orgName?: string;
  orgLogo?: string;
  notificationCount?: number;
  onNavigate?: (href: string) => void;
  onSearch?: () => void;
  onNotificationsClick?: () => void;
  onHelpClick?: () => void;
  onLogout?: () => void;
}

export function AppShell({
  children,
  navigationItems,
  activeHref,
  user,
  orgName = "Cohort LMS",
  orgLogo,
  notificationCount = 0,
  onNavigate,
  onSearch,
  onNotificationsClick,
  onHelpClick,
  onLogout,
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = navigationItems || createDefaultNavItems(activeHref);

  return (
    <div className="flex h-screen bg-stone-50 dark:bg-stone-950">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-stone-200 bg-white transition-transform duration-200 dark:border-stone-800 dark:bg-stone-900 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Org Header */}
        <div className="flex h-16 items-center gap-3 border-b border-stone-200 px-4 dark:border-stone-800">
          {orgLogo ? (
            <img src={orgLogo} alt={orgName} className="h-8 w-8 rounded-lg" />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-sm font-bold text-white dark:bg-neutral-100 dark:text-neutral-900">
              {orgName.charAt(0)}
            </div>
          )}
          <span className="font-semibold text-neutral-900 dark:text-neutral-100">
            {orgName}
          </span>
          {/* Mobile close button */}
          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto rounded-lg p-1 text-stone-500 hover:bg-stone-100 lg:hidden dark:hover:bg-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex flex-1 flex-col overflow-y-auto p-4">
          <MainNav
            items={navItems}
            userRole={user.role}
            onNavigate={(href) => {
              onNavigate?.(href);
              setSidebarOpen(false);
            }}
            onSearch={onSearch}
            notificationCount={notificationCount}
            onNotificationsClick={onNotificationsClick}
            onHelpClick={onHelpClick}
          />
        </div>

        {/* User Menu */}
        <div className="border-t border-stone-200 p-4 dark:border-stone-800">
          <UserMenu user={user} onLogout={onLogout} />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Mobile Header */}
        <header className="flex h-16 items-center gap-4 border-b border-stone-200 bg-white px-4 dark:border-stone-800 dark:bg-stone-900 lg:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <Menu className="h-5 w-5" />
          </button>
          {orgLogo ? (
            <img src={orgLogo} alt={orgName} className="h-8 w-8 rounded-lg" />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-sm font-bold text-white dark:bg-neutral-100 dark:text-neutral-900">
              {orgName.charAt(0)}
            </div>
          )}
          <span className="font-semibold text-neutral-900 dark:text-neutral-100">
            {orgName}
          </span>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
