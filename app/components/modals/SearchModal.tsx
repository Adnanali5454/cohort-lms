"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  Search,
  X,
  Loader2,
  BookOpen,
  GraduationCap,
  Users,
  ClipboardList,
  FileQuestion,
  Video,
  Award,
  Briefcase,
  Building2,
  ArrowRight,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { createDefaultNavItems } from "../shell/MainNav";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (href: string) => void;
}

interface SearchResult {
  id: string;
  label: string;
  description: string;
  href: string;
}

type SearchResults = Record<string, SearchResult[]>;

const categoryMeta: Record<string, { label: string; icon: React.ReactNode }> = {
  courses: { label: "Courses", icon: <BookOpen className="h-4 w-4" /> },
  cohorts: { label: "Cohorts", icon: <GraduationCap className="h-4 w-4" /> },
  users: { label: "Users", icon: <Users className="h-4 w-4" /> },
  assignments: { label: "Assignments", icon: <ClipboardList className="h-4 w-4" /> },
  assessments: { label: "Assessments", icon: <FileQuestion className="h-4 w-4" /> },
  sessions: { label: "Sessions", icon: <Video className="h-4 w-4" /> },
  certificates: { label: "Certificates", icon: <Award className="h-4 w-4" /> },
  placements: { label: "Placements", icon: <Briefcase className="h-4 w-4" /> },
  organizations: { label: "Organizations", icon: <Building2 className="h-4 w-4" /> },
};

const superAdminQuickLinks = [
  { label: "Dashboard", href: "/superadmin" },
  { label: "Organizations", href: "/superadmin/organizations" },
  { label: "All Users", href: "/superadmin/users" },
  { label: "Analytics", href: "/superadmin/analytics" },
  { label: "Settings", href: "/superadmin/settings" },
  { label: "Security", href: "/superadmin/security" },
  { label: "Audit Logs", href: "/superadmin/logs" },
];

export function SearchModal({ isOpen, onClose, onNavigate }: SearchModalProps) {
  const { data: session } = useSession();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>({});
  const [isSearching, setIsSearching] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const role = session?.user?.role;

  // Build flat list of navigable items for keyboard navigation
  const flatItems = (() => {
    if (query.length < 2) {
      // Quick links
      if (role === "super_admin") {
        return superAdminQuickLinks;
      }
      const navItems = createDefaultNavItems();
      return navItems
        .filter((item) => role && item.roles.includes(role))
        .map((item) => ({ label: item.label, href: item.href }));
    }
    // Search results
    const items: { label: string; href: string; description?: string; category?: string }[] = [];
    for (const [category, categoryResults] of Object.entries(results)) {
      for (const r of categoryResults) {
        items.push({ label: r.label, href: r.href, description: r.description, category });
      }
    }
    return items;
  })();

  const search = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults({});
      setIsSearching(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsSearching(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
        signal: controller.signal,
      });
      if (res.ok) {
        const data = await res.json();
        setResults(data);
        setSelectedIndex(0);
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
    } finally {
      if (!controller.signal.aborted) {
        setIsSearching(false);
      }
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      setQuery("");
      setResults({});
      setSelectedIndex(0);
    } else {
      abortRef.current?.abort();
    }
  }, [isOpen]);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(query), 300);
    return () => clearTimeout(debounceRef.current);
  }, [query, search]);

  const handleSelect = (href: string) => {
    onClose();
    onNavigate(href);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, flatItems.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = flatItems[selectedIndex];
      if (item) handleSelect(item.href);
    }
  };

  if (!isOpen) return null;

  const showEmptyState = query.length < 2;
  const hasResults = Object.keys(results).length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-[10vh] backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="relative flex w-full max-w-2xl flex-col rounded-xl border border-stone-200 bg-white shadow-2xl dark:border-stone-800 dark:bg-stone-900">
        {/* Search input */}
        <div className="flex items-center gap-3 border-b border-stone-200 p-4 dark:border-stone-800">
          <Search className="h-5 w-5 text-stone-500" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search courses, users, cohorts..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-stone-400 dark:text-stone-100"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          {isSearching && <Loader2 className="h-4 w-4 animate-spin text-stone-500" />}
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-4 w-4 text-stone-500" />
          </button>
        </div>

        {/* Results / Quick Links */}
        <div className="max-h-[60vh] overflow-y-auto">
          {showEmptyState ? (
            <div className="p-2">
              <p className="px-3 py-2 text-xs font-medium uppercase tracking-wider text-stone-400 dark:text-stone-500">
                Quick Navigation
              </p>
              {flatItems.map((item, i) => (
                <button
                  key={item.href}
                  onClick={() => handleSelect(item.href)}
                  onMouseEnter={() => setSelectedIndex(i)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                    i === selectedIndex
                      ? "bg-stone-100 text-stone-900 dark:bg-stone-800 dark:text-stone-100"
                      : "text-stone-700 dark:text-stone-300"
                  }`}
                >
                  <ArrowRight className="h-4 w-4 text-stone-400" />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          ) : isSearching && !hasResults ? (
            <div className="p-8 text-center text-sm text-stone-500 dark:text-stone-400">
              Searching...
            </div>
          ) : !hasResults ? (
            <div className="p-8 text-center text-sm text-stone-500 dark:text-stone-400">
              No results found for &quot;{query}&quot;
            </div>
          ) : (
            <div className="p-2">
              {(() => {
                let globalIndex = 0;
                return Object.entries(results).map(([category, items]) => {
                  const meta = categoryMeta[category] || { label: category, icon: null };
                  return (
                    <div key={category} className="mb-1">
                      <p className="flex items-center gap-2 px-3 py-2 text-xs font-medium uppercase tracking-wider text-stone-400 dark:text-stone-500">
                        {meta.icon}
                        {meta.label}
                      </p>
                      {items.map((item) => {
                        const idx = globalIndex++;
                        return (
                          <button
                            key={item.id}
                            onClick={() => handleSelect(item.href)}
                            onMouseEnter={() => setSelectedIndex(idx)}
                            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                              idx === selectedIndex
                                ? "bg-stone-100 text-stone-900 dark:bg-stone-800 dark:text-stone-100"
                                : "text-stone-700 dark:text-stone-300"
                            }`}
                          >
                            <span className="font-medium">{item.label}</span>
                            {item.description && (
                              <span className="ml-auto truncate text-xs text-stone-400 dark:text-stone-500">
                                {item.description}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </div>

        {/* Footer with keyboard hints */}
        <div className="flex items-center gap-4 border-t border-stone-200 px-4 py-2 text-xs text-stone-400 dark:border-stone-800 dark:text-stone-500">
          <span className="flex items-center gap-1">
            <kbd className="rounded bg-stone-100 px-1.5 py-0.5 font-mono dark:bg-stone-800">↑↓</kbd>
            navigate
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded bg-stone-100 px-1.5 py-0.5 font-mono dark:bg-stone-800">↵</kbd>
            select
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded bg-stone-100 px-1.5 py-0.5 font-mono dark:bg-stone-800">esc</kbd>
            close
          </span>
        </div>
      </div>
    </div>
  );
}
