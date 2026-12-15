"use client";

import { LogOut, ChevronUp, User } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { DarkModeToggle } from "@/app/components/DarkModeToggle";

export interface UserMenuProps {
  user: {
    name: string;
    email?: string;
    role?: "learner" | "mentor" | "admin" | "super_admin";
    avatarUrl?: string | null;
  };
  onLogout?: () => void;
}

export function UserMenu({ user, onLogout }: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const roleLabels: Record<string, string> = {
    learner: "Learner",
    mentor: "Mentor",
    admin: "Admin",
    super_admin: "Super Admin",
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center gap-3 rounded-lg border border-stone-200 bg-white p-3 text-left transition-colors hover:bg-stone-50 dark:border-stone-800 dark:bg-stone-900 dark:hover:bg-stone-800"
      >
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.name}
            className="h-9 w-9 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-900 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-900">
            {initials}
          </div>
        )}
        <div className="flex-1 truncate">
          <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
            {user.name}
          </p>
          {user.role && (
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {roleLabels[user.role] || user.role}
            </p>
          )}
        </div>
        <ChevronUp
          className={`h-4 w-4 text-stone-400 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute bottom-full left-0 z-20 mb-2 w-full rounded-lg border border-stone-200 bg-white py-1 shadow-lg dark:border-stone-800 dark:bg-stone-900">
            {user.email && (
              <div className="border-b border-stone-100 px-3 py-2 dark:border-stone-800">
                <p className="truncate text-xs text-stone-500 dark:text-stone-400">
                  {user.email}
                </p>
              </div>
            )}
            <button
              onClick={() => {
                setIsOpen(false);
                router.push("/profile");
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-stone-700 transition-colors hover:bg-stone-50 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              <User className="h-4 w-4" />
              My Profile
            </button>
            <DarkModeToggle variant="menu" />
            <div className="border-t border-stone-100 dark:border-stone-800" />
            <button
              onClick={() => {
                setIsOpen(false);
                onLogout?.();
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-stone-700 transition-colors hover:bg-stone-50 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </>
      )}
    </div>
  );
}
