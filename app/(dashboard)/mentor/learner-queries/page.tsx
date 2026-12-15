"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { AlertCircle, MessageSquare, Search, CheckCircle, Filter } from "lucide-react";

interface LearnerQuery {
  id: string;
  title: string;
  preview: string;
  status: "open" | "resolved";
  needsAction: boolean;
  escalationReason: string | null;
  closedAt: string | null;
  closedBy: string | null;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  learner: { id: string; name: string; email: string; role: string } | null;
}

const FILTERS = [
  { value: "action", label: "Needs action" },
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
  { value: "", label: "All" },
] as const;

export default function MentorLearnerQueriesPage() {
  const [queries, setQueries] = useState<LearnerQuery[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("action");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ limit: "100" });
        if (filter === "action") params.set("needsAction", "true");
        else if (filter === "open") params.set("status", "open");
        else if (filter === "resolved") params.set("status", "resolved");

        const res = await fetch(`/api/mentor/ai/conversations?${params}`);
        if (res.ok) {
          const data = await res.json();
          setQueries(data.data ?? []);
        }
      } catch (err) {
        console.error("Failed to fetch queries:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [filter]);

  const filtered = queries.filter((q) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      q.title.toLowerCase().includes(s) ||
      q.preview.toLowerCase().includes(s) ||
      q.learner?.name.toLowerCase().includes(s) ||
      q.learner?.email.toLowerCase().includes(s)
    );
  });

  const actionCount = queries.filter((q) => q.needsAction).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
          Learner Queries
        </h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          AI assistant conversations from your cohort learners.{" "}
          {actionCount > 0 ? `${actionCount} flagged for review.` : "Nothing flagged right now."}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by learner or title..."
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
          />
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white p-1 dark:border-stone-700 dark:bg-stone-900">
          <Filter className="ml-2 h-4 w-4 text-stone-400" />
          {FILTERS.map((f) => (
            <button
              key={f.value || "all"}
              onClick={() => setFilter(f.value)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                filter === f.value
                  ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900"
                  : "text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-stone-600" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
          <MessageSquare className="mb-2 h-8 w-8 text-stone-300" />
          <p className="text-sm text-stone-400">No conversations match this filter.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950">
          {filtered.map((q, idx) => (
            <Link
              href={`/mentor/learner-queries/${q.id}`}
              key={q.id}
              className={`block px-4 py-4 transition-colors hover:bg-stone-50 dark:hover:bg-stone-900 ${
                idx > 0 ? "border-t border-stone-100 dark:border-stone-800" : ""
              }`}
            >
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-stone-900 dark:text-stone-100">
                      {q.learner?.name || "Unknown learner"}
                    </p>
                    {q.needsAction && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                        <AlertCircle className="h-3 w-3" />
                        Action required
                      </span>
                    )}
                    {q.status === "resolved" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-400">
                        <CheckCircle className="h-3 w-3" />
                        Resolved
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-stone-700 dark:text-stone-300">
                    {q.title}
                  </p>
                  {q.escalationReason && (
                    <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                      Reason: {q.escalationReason}
                    </p>
                  )}
                  <p className="mt-1 line-clamp-1 text-xs text-stone-500 dark:text-stone-500">
                    {q.preview}
                  </p>
                </div>
                <div className="text-right text-xs text-stone-400">
                  <p>{new Date(q.updatedAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  })}</p>
                  <p className="mt-1">{q.messageCount} {q.messageCount === 1 ? "msg" : "msgs"}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
