"use client";

import { useState, useEffect, useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { AppShell } from "./AppShell";
import { NotificationPanel } from "./NotificationPanel";
import { SearchModal, HelpModal } from "../modals";

interface ShellLayoutProps {
  children: React.ReactNode;
}

export function ShellLayout({ children }: ShellLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const activeHref = queryString ? `${pathname}?${queryString}` : pathname;
  const { data: session, status } = useSession();
  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);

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

  // Fetch initial notification count
  useEffect(() => {
    fetchNotificationCount();
  }, []);

  const fetchNotificationCount = async () => {
    try {
      const res = await fetch("/api/notifications?limit=1");
      if (res.ok) {
        const data = await res.json();
        setNotificationCount(data.data?.unreadCount ?? 0);
      }
    } catch {
      // Silently fail
    }
  };

  const handleNavigate = (href: string) => {
    router.push(href);
  };

  const handleSearch = () => {
    setIsSearchOpen(true);
  };

  const handleNotificationsClick = () => {
    setNotificationPanelOpen(true);
  };

  const handleHelpClick = () => {
    setIsHelpOpen(true);
  };

  const handleLogout = async () => {
    await signOut({ callbackUrl: "/login" });
  };

  const handleNotificationCountChange = useCallback((count: number) => {
    setNotificationCount(count);
  }, []);

  // Show loading state while session is being fetched
  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center bg-stone-50 dark:bg-stone-950">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-neutral-900 dark:border-stone-800 dark:border-t-neutral-100" />
          <p className="text-sm text-stone-600 dark:text-stone-400">Loading...</p>
        </div>
      </div>
    );
  }

  // Default user if session is not available (shouldn't happen with proper middleware)
  const user = session?.user
    ? {
        name: session.user.name,
        email: session.user.email,
        role: session.user.role,
        avatarUrl: session.user.avatarUrl,
      }
    : {
        name: "Guest",
        email: "",
        role: "learner" as const,
        avatarUrl: null,
      };

  return (
    <>
      <AppShell
        user={user}
        activeHref={activeHref}
        notificationCount={notificationCount}
        onNavigate={handleNavigate}
        onSearch={handleSearch}
        onNotificationsClick={handleNotificationsClick}
        onHelpClick={handleHelpClick}
        onLogout={handleLogout}
      >
        {children}
      </AppShell>

      <NotificationPanel
        isOpen={notificationPanelOpen}
        onClose={() => setNotificationPanelOpen(false)}
        onCountChange={handleNotificationCountChange}
      />
      <SearchModal 
        isOpen={isSearchOpen} 
        onClose={() => setIsSearchOpen(false)} 
        onNavigate={handleNavigate}
      />
      <HelpModal 
        isOpen={isHelpOpen} 
        onClose={() => setIsHelpOpen(false)} 
      />
    </>
  );
}
