"use client";

import { useState, useEffect, useRef } from "react";
import {
  MessageSquare,
  Search,
  Reply,
  Check,
  Plus,
  X,
  Loader2,
  Linkedin,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  Download,
} from "lucide-react";

interface UserSearchResult {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: string;
}

interface Course {
  id: string;
  title: string;
}

interface Session {
  id: string;
  title: string;
}

interface FeedbackAnswers {
  npsClass?: number;
  npsLms?: number;
  facultyApproachable?: number;
  mentorClarity?: number;
  suggestions?: string | null;
  [key: string]: unknown;
}

interface Feedback {
  id: string;
  user: { id: string; name: string; email: string; avatarUrl: string | null };
  submitterRole: string | null;
  target: { id: string; title: string } | null;
  cohort: { id: string; name: string } | null;
  type: string;
  rating: number | null;
  npsScore: number | null;
  comment: string | null;
  answers: FeedbackAnswers | null;
  linkedinUrl: string | null;
  isTestimonial: boolean;
  testimonialType: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  adminResponse: string | null;
  respondedAt: string | null;
  createdAt: string;
}

interface Toast {
  type: "success" | "error";
  message: string;
}

const SESSION_QUESTIONS: { key: keyof FeedbackAnswers; label: string }[] = [
  {
    key: "npsClass",
    label: "How likely are you to recommend this UI/UX Design class to a friend or colleague?",
  },
  {
    key: "npsLms",
    label: "How likely are you to recommend the learning experience on this platform (LMS, sessions, support)?",
  },
  {
    key: "facultyApproachable",
    label: "How approachable was the faculty when you needed help?",
  },
  {
    key: "mentorClarity",
    label: "How clearly did the mentor explain the concepts in today's session?",
  },
];

function RatingBadge({ value }: { value: number | null | undefined }) {
  if (!value) return <span className="text-xs text-stone-400">—</span>;
  const color =
    value >= 9
      ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
      : value >= 7
      ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
      : value >= 5
      ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
      : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-semibold ${color}`}>
      {value}/10
    </span>
  );
}

export default function AdminFeedbackPage() {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [cohortFilter, setCohortFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("learner"); // learner (default) | mentor
  // CSV export — date range filters apply only to the download (BT-255 item 2)
  const [exportFrom, setExportFrom] = useState("");
  const [exportTo, setExportTo] = useState("");
  const [exporting, setExporting] = useState(false);

  const [availableCohorts, setAvailableCohorts] = useState<{ id: string; name: string }[]>([]);
  // CSAT / NSAT summary for the current filter set (computed server-side).
  const [stats, setStats] = useState<{ responses: number; csat: number; nsat: number } | null>(null);
  // Per-mentor average rating (from the session "mentor clarity" question).
  const [mentorFeedback, setMentorFeedback] = useState<
    { mentorId: string; mentorName: string; avgRating: number; responses: number }[]
  >([]);

  // Respond modal
  const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(null);
  const [responseText, setResponseText] = useState("");

  // Detail view modal
  const [viewingFeedback, setViewingFeedback] = useState<Feedback | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [showAddModal, setShowAddModal] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);

  // User search state
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [userSearchResults, setUserSearchResults] = useState<UserSearchResult[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserSearchResult | null>(null);
  const userSearchRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
    userId: "",
    category: "" as "" | "feedback" | "testimonial",
    type: "course" as "course" | "session",
    targetId: "",
    rating: 5,
    npsScore: "",
    comment: "",
    linkedinUrl: "",
    testimonialType: "learner" as "learner" | "mentor",
    isPublished: false,
  });

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userSearchRef.current && !userSearchRef.current.contains(event.target as Node)) {
        setShowUserDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    fetchFeedbacks();
  }, [searchQuery, typeFilter, categoryFilter, cohortFilter, roleFilter, pagination.page]);

  useEffect(() => {
    fetchCourses();
    fetchSessions();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (userSearchQuery.length >= 2) {
        searchUsers(userSearchQuery);
      } else {
        setUserSearchResults([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [userSearchQuery]);

  const fetchCourses = async () => {
    try {
      const res = await fetch("/api/admin/courses?limit=200");
      const data = await res.json();
      setCourses(data.data || []);
    } catch (error) {
      console.error("Failed to fetch courses:", error);
    }
  };

  const fetchSessions = async () => {
    try {
      const res = await fetch("/api/sessions?limit=200");
      const data = await res.json();
      setSessions(data.data || []);
    } catch (error) {
      console.error("Failed to fetch sessions:", error);
    }
  };

  const searchUsers = async (query: string) => {
    try {
      setSearchingUsers(true);
      const res = await fetch(`/api/admin/users/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      const results = Array.isArray(data) ? data : (data.data || []);
      setUserSearchResults(results);
      setShowUserDropdown(true);
    } catch (error) {
      console.error("Failed to search users:", error);
    } finally {
      setSearchingUsers(false);
    }
  };

  const selectUser = (user: UserSearchResult) => {
    setSelectedUser(user);
    setFormData((prev) => ({
      ...prev,
      userId: user.id,
      testimonialType: user.role === "mentor" ? "mentor" : "learner",
    }));
    setUserSearchQuery(user.name);
    setShowUserDropdown(false);
  };

  const fetchFeedbacks = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      });
      if (searchQuery) params.set("search", searchQuery);
      if (typeFilter) params.set("type", typeFilter);
      if (categoryFilter === "testimonial") params.set("isTestimonial", "true");
      if (categoryFilter === "feedback") params.set("isTestimonial", "false");
      if (cohortFilter) params.set("cohortId", cohortFilter);
      if (roleFilter) params.set("role", roleFilter);

      const res = await fetch(`/api/admin/feedback?${params}`);
      const data = await res.json();
      const list: Feedback[] = data.data || [];
      setFeedbacks(list);
      setStats(data.stats ?? null);
      setMentorFeedback(data.mentorFeedback ?? []);
      setPagination((prev) => ({
        ...prev,
        total: data.pagination?.total || 0,
        totalPages: data.pagination?.totalPages || 0,
      }));

      // Cohort list comes directly from the API (all org cohorts, not derived from feedbacks)
      if (data.cohorts) {
        setAvailableCohorts(data.cohorts);
      }
    } catch (error) {
      console.error("Failed to fetch feedback:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = async () => {
    if (exporting) return;
    if (exportFrom && exportTo && exportFrom > exportTo) {
      showToast("error", "Start date must be on or before end date");
      return;
    }
    try {
      setExporting(true);
      const params = new URLSearchParams({ type: "session" });
      if (cohortFilter) params.set("cohortId", cohortFilter);
      if (exportFrom) params.set("from", exportFrom);
      if (exportTo) params.set("to", exportTo);

      const res = await fetch(`/api/admin/feedback/export?${params}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast("error", data.error || "Failed to export feedback");
        return;
      }
      const blob = await res.blob();
      // Pull filename from Content-Disposition if present, else fall back
      const disposition = res.headers.get("content-disposition") || "";
      const match = /filename="?([^"]+)"?/i.exec(disposition);
      const filename = match?.[1] || `feedback-${new Date().toISOString().slice(0, 10)}.csv`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("success", "Feedback exported");
    } catch (err) {
      console.error("Export failed:", err);
      showToast("error", "Failed to export feedback");
    } finally {
      setExporting(false);
    }
  };

  const handleRespond = async () => {
    if (!selectedFeedback || !responseText.trim()) return;
    try {
      setSubmitting(true);
      const res = await fetch(`/api/admin/feedback/${selectedFeedback.id}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response: responseText }),
      });
      if (res.ok) {
        setSelectedFeedback(null);
        setResponseText("");
        fetchFeedbacks();
        showToast("success", "Response sent successfully");
      } else {
        showToast("error", "Failed to send response");
      }
    } catch (error) {
      console.error("Failed to respond:", error);
      showToast("error", "Failed to send response");
    } finally {
      setSubmitting(false);
    }
  };

  const missingFields = [
    !formData.userId && "User",
    !formData.category && "Feedback Category",
    !formData.targetId && (formData.type === "course" ? "Course" : "Session"),
    !formData.comment.trim() && "Feedback Text",
  ].filter(Boolean) as string[];

  const isFormValid = missingFields.length === 0;

  const handleSubmitFeedback = async () => {
    if (!isFormValid) return;
    try {
      setSubmitting(true);
      const res = await fetch("/api/admin/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: formData.userId,
          type: formData.type,
          targetId: formData.targetId,
          rating: formData.rating,
          npsScore: parseInt(formData.npsScore),
          comment: formData.comment,
          linkedinUrl: formData.linkedinUrl || null,
          isTestimonial: formData.category === "testimonial",
          testimonialType: formData.testimonialType,
          isPublished: formData.isPublished,
        }),
      });
      if (res.ok) {
        setShowAddModal(false);
        resetForm();
        fetchFeedbacks();
        showToast(
          "success",
          `${formData.category === "testimonial" ? "Testimonial" : "Feedback"} created successfully`
        );
      } else {
        const error = await res.json();
        showToast("error", error.error || "Failed to create feedback");
      }
    } catch (error) {
      console.error("Failed to create feedback:", error);
      showToast("error", "Failed to create feedback");
    } finally {
      setSubmitting(false);
    }
  };

  const togglePublished = async (feedback: Feedback) => {
    try {
      const res = await fetch(`/api/admin/feedback/${feedback.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !feedback.isPublished }),
      });
      if (res.ok) fetchFeedbacks();
    } catch (error) {
      console.error("Failed to toggle publish status:", error);
    }
  };

  const resetForm = () => {
    setFormData({
      userId: "",
      category: "",
      type: "course",
      targetId: "",
      rating: 5,
      npsScore: "",
      comment: "",
      linkedinUrl: "",
      testimonialType: "learner",
      isPublished: false,
    });
    setSelectedUser(null);
    setUserSearchQuery("");
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "course":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      case "session":
        return "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400";
      default:
        return "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-400";
    }
  };

  const inputClass = (hasError?: boolean) =>
    `w-full rounded-lg border px-4 py-2 text-sm focus:outline-none dark:bg-stone-800 ${
      hasError
        ? "border-red-400 focus:border-red-500"
        : "border-stone-200 focus:border-blue-500 dark:border-stone-700"
    }`;

  // Client-side cohort filter applied on top of server-filtered list
  // Cohort filtering is now done server-side (see fetchFeedbacks), so the list
  // returned is already scoped to the selected cohort across all pages.
  const displayedFeedbacks = feedbacks;

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-lg px-4 py-3 shadow-lg text-sm font-medium text-white ${
            toast.type === "success" ? "bg-green-600" : "bg-red-600"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          {toast.message}
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
            Feedback & Testimonials
          </h1>
          <p className="text-stone-500 dark:text-stone-400">
            Manage user feedback and collect testimonials
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setShowAddModal(true); }}
          className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
        >
          <Plus className="h-4 w-4" />
          Add Feedback
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPagination((p) => ({ ...p, page: 1 })); }}
            placeholder="Search feedback..."
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-10 pr-4 text-sm focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => { setTypeFilter(e.target.value); setPagination((p) => ({ ...p, page: 1 })); }}
          className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
        >
          <option value="">All Types</option>
          <option value="course">Course</option>
          <option value="session">Session</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setPagination((p) => ({ ...p, page: 1 })); }}
          className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
        >
          <option value="">All</option>
          <option value="feedback">Feedback</option>
          <option value="testimonial">Testimonials</option>
        </select>
        {availableCohorts.length > 0 && (
          <select
            value={cohortFilter}
            onChange={(e) => {
              setCohortFilter(e.target.value);
              setPagination((prev) => ({ ...prev, page: 1 }));
            }}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
          >
            <option value="">All Cohorts</option>
            {availableCohorts.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        )}
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPagination((prev) => ({ ...prev, page: 1 }));
          }}
          className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
        >
          <option value="learner">Students</option>
          <option value="mentor">Mentors</option>
        </select>

        {/* CSV export — applies cohort filter + date range. BT-255 item 2 */}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1 text-xs text-stone-500 dark:text-stone-400">
            From
            <input
              type="date"
              value={exportFrom}
              onChange={(e) => setExportFrom(e.target.value)}
              className="rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-sm dark:border-stone-700 dark:bg-stone-800"
            />
          </label>
          <label className="flex items-center gap-1 text-xs text-stone-500 dark:text-stone-400">
            To
            <input
              type="date"
              value={exportTo}
              onChange={(e) => setExportTo(e.target.value)}
              className="rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-sm dark:border-stone-700 dark:bg-stone-800"
            />
          </label>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
            title="Export session feedback as CSV"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Export CSV
          </button>
        </div>
      </div>

      {/* CSAT / NSAT summary — reflects the current filters (cohort, type, etc.) */}
      {stats && stats.responses > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">CSAT</p>
            <p className="mt-1 text-2xl font-semibold text-emerald-600 dark:text-emerald-400">
              {stats.csat}
              <span className="text-base font-normal text-stone-400">/10</span>
            </p>
            <p className="mt-0.5 text-[11px] text-stone-400">Avg satisfaction</p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">NSAT</p>
            <p
              className={`mt-1 text-2xl font-semibold ${
                stats.nsat >= 0
                  ? "text-indigo-600 dark:text-indigo-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {stats.nsat > 0 ? "+" : ""}
              {stats.nsat}
            </p>
            <p className="mt-0.5 text-[11px] text-stone-400">% satisfied − % dissatisfied</p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Responses</p>
            <p className="mt-1 text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              {stats.responses}
            </p>
            <p className="mt-0.5 text-[11px] text-stone-400">
              {cohortFilter ? "in this cohort" : "all cohorts"}
            </p>
          </div>
        </div>
      )}

      {/* Mentor Feedback — per-mentor average of the session "mentor clarity"
          rating, respecting the current filters. */}
      {mentorFeedback.length > 0 && (
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Mentor Ratings
          </h3>
          <p className="mb-4 mt-0.5 text-xs text-stone-400">
            Average mentor rating from student feedback
          </p>
          <div className="space-y-3">
            {mentorFeedback.map((m) => (
              <div key={m.mentorId} className="flex items-center gap-3">
                <span className="w-32 shrink-0 truncate text-sm text-stone-700 dark:text-stone-300 sm:w-44">
                  {m.mentorName}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                  <div
                    className={`h-2 rounded-full ${
                      m.avgRating >= 8
                        ? "bg-emerald-500"
                        : m.avgRating >= 5
                        ? "bg-amber-500"
                        : "bg-rose-500"
                    }`}
                    style={{ width: `${Math.min(100, (m.avgRating / 10) * 100)}%` }}
                  />
                </div>
                <span className="w-14 shrink-0 text-right text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  {m.avgRating}/10
                </span>
                <span className="w-16 shrink-0 text-right text-xs text-stone-400">
                  {m.responses} resp.
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Feedback List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800" />
          ))}
        </div>
      ) : displayedFeedbacks.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
          <MessageSquare className="mx-auto h-12 w-12 text-stone-400" />
          <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">No feedback found</h3>
          <p className="mt-2 text-stone-500">
            {searchQuery || typeFilter || categoryFilter || cohortFilter
              ? "Try adjusting your filters"
              : "Feedback from users will appear here"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayedFeedbacks.map((feedback) => {
            const q1Rating = feedback.answers?.npsClass as number | undefined;
            return (
              <div
                key={feedback.id}
                onClick={() => setViewingFeedback(feedback)}
                className="cursor-pointer rounded-xl border border-stone-200 bg-white p-5 transition-shadow hover:shadow-md dark:border-stone-800 dark:bg-stone-900"
              >
                <div className="flex items-start justify-between gap-4">
                  {/* Left: user + session + cohort */}
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-blue-500 to-purple-600">
                      {feedback.user.avatarUrl ? (
                        <img src={feedback.user.avatarUrl} alt={feedback.user.name} className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-sm font-medium text-white">{feedback.user.name.charAt(0)}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-stone-900 dark:text-white">{feedback.user.name}</p>
                      <p className="text-xs text-stone-500">{feedback.user.email}</p>
                      {feedback.target && (
                        <p className="mt-1 text-sm font-semibold text-stone-800 dark:text-stone-200 truncate">
                          {feedback.target.title}
                        </p>
                      )}
                      {feedback.cohort && (
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {feedback.cohort.name}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: rating + tags + actions */}
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <div className="flex items-center gap-2">
                      {/* Tags */}
                      {feedback.isTestimonial ? (
                        <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700 dark:bg-purple-900/30 dark:text-purple-400">
                          Testimonial
                        </span>
                      ) : (
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-400">
                          Feedback
                        </span>
                      )}
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${getTypeColor(feedback.type)}`}>
                        {feedback.type}
                      </span>
                      {feedback.submitterRole && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            feedback.submitterRole === "mentor"
                              ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300"
                              : "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300"
                          }`}
                        >
                          {feedback.submitterRole === "mentor" ? "Mentor" : "Student"}
                        </span>
                      )}
                      {feedback.isTestimonial && (
                        <button
                          onClick={(e) => { e.stopPropagation(); togglePublished(feedback); }}
                          className={`rounded-lg p-1 ${
                            feedback.isPublished
                              ? "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
                              : "bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400"
                          }`}
                          title={feedback.isPublished ? "Published — click to unpublish" : "Not published — click to publish"}
                        >
                          {feedback.isPublished ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                        </button>
                      )}
                    </div>

                    {/* Q1 rating badge — only for session feedback with answers */}
                    {feedback.type === "session" && (
                      <RatingBadge value={q1Rating ?? feedback.rating} />
                    )}

                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-stone-400">
                        {new Date(feedback.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric", month: "short", year: "numeric",
                        })}
                      </span>
                      {!feedback.adminResponse && (
                        <button
                          onClick={(e) => { e.stopPropagation(); setSelectedFeedback(feedback); setResponseText(""); }}
                          className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
                        >
                          <Reply className="h-3.5 w-3.5" />
                          Respond
                        </button>
                      )}
                      <ChevronRight className="h-4 w-4 text-stone-400" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
            disabled={pagination.page === 1}
            className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-stone-700"
          >
            Previous
          </button>
          <span className="text-sm text-stone-500">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
            disabled={pagination.page === pagination.totalPages}
            className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-stone-700"
          >
            Next
          </button>
        </div>
      )}

      {/* ── Detail View Modal ── */}
      {viewingFeedback && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setViewingFeedback(null)}
        >
          <div
            className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-xl dark:bg-stone-900"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="sticky top-0 z-10 flex items-start justify-between border-b border-stone-200 bg-white px-6 py-4 dark:border-stone-700 dark:bg-stone-900">
              <h3 className="text-lg font-semibold text-stone-900 dark:text-white">Session Feedback</h3>
              <button
                onClick={() => setViewingFeedback(null)}
                className="ml-4 shrink-0 rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 px-6 py-5">
              {/* User info */}
              <div className="rounded-xl border border-stone-100 bg-stone-50 p-4 dark:border-stone-700 dark:bg-stone-800">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-blue-500 to-purple-600">
                    {viewingFeedback.user.avatarUrl ? (
                      <img src={viewingFeedback.user.avatarUrl} alt={viewingFeedback.user.name} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-sm font-medium text-white">{viewingFeedback.user.name.charAt(0)}</span>
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-stone-900 dark:text-white">{viewingFeedback.user.name}</p>
                    <p className="text-sm text-stone-500">{viewingFeedback.user.email}</p>
                  </div>
                </div>
                <div className="mt-3 space-y-1 text-sm">
                  {viewingFeedback.target && (
                    <div className="flex items-center gap-2">
                      <span className="w-16 shrink-0 text-stone-400">Session</span>
                      <span className="font-medium text-stone-800 dark:text-stone-200">{viewingFeedback.target.title}</span>
                    </div>
                  )}
                  {viewingFeedback.cohort && (
                    <div className="flex items-center gap-2">
                      <span className="w-16 shrink-0 text-stone-400">Cohort</span>
                      <span className="font-medium text-stone-800 dark:text-stone-200">{viewingFeedback.cohort.name}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="w-16 shrink-0 text-stone-400">Date</span>
                    <span className="text-stone-700 dark:text-stone-300">
                      {new Date(viewingFeedback.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric", month: "long", year: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Structured answers (Q1–Q4 ratings) */}
              {viewingFeedback.answers ? (
                <div className="space-y-4">
                  {SESSION_QUESTIONS.map((q, idx) => {
                    const val = viewingFeedback.answers?.[q.key] as number | undefined;
                    return (
                      <div key={q.key} className="flex items-start justify-between gap-4">
                        <p className="text-sm text-stone-700 dark:text-stone-300">
                          <span className="mr-1 font-medium text-stone-400">Q{idx + 1}.</span>
                          {q.label}
                        </p>
                        <div className="shrink-0">
                          <RatingBadge value={val} />
                        </div>
                      </div>
                    );
                  })}

                  {/* Q5: Suggestions */}
                  <div>
                    <p className="mb-1 text-sm font-medium text-stone-400">Q5. Any suggestions or feedback to help us improve future sessions?</p>
                    {viewingFeedback.answers.suggestions ? (
                      <p className="rounded-lg border border-stone-100 bg-stone-50 px-4 py-3 text-sm text-stone-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300">
                        {viewingFeedback.answers.suggestions}
                      </p>
                    ) : (
                      <p className="text-sm italic text-stone-400">No feedback provided</p>
                    )}
                  </div>
                </div>
              ) : (
                /* Fallback for non-structured feedback (course feedback, legacy records) */
                <div className="space-y-3">
                  {viewingFeedback.rating !== null && viewingFeedback.rating > 0 && (
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-stone-500">Rating</span>
                      <RatingBadge value={viewingFeedback.rating} />
                    </div>
                  )}
                  {viewingFeedback.npsScore !== null && (
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-stone-500">NPS Score</span>
                      <RatingBadge value={viewingFeedback.npsScore} />
                    </div>
                  )}
                  {viewingFeedback.comment && (
                    <div>
                      <p className="mb-1 text-sm font-medium text-stone-500">Comment</p>
                      <p className="rounded-lg border border-stone-100 bg-stone-50 px-4 py-3 text-sm text-stone-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300">
                        {viewingFeedback.comment}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Admin response (if exists) */}
              {viewingFeedback.adminResponse && (
                <div className="rounded-lg bg-blue-50 p-4 dark:bg-blue-900/20">
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">Admin Response</p>
                  <p className="mt-1 text-sm text-stone-700 dark:text-stone-300">{viewingFeedback.adminResponse}</p>
                </div>
              )}

              {/* LinkedIn */}
              {viewingFeedback.linkedinUrl && (
                <a
                  href={viewingFeedback.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:underline dark:text-blue-400"
                >
                  <Linkedin className="h-4 w-4" />
                  View LinkedIn Profile
                </a>
              )}

              {/* Respond button inside modal */}
              {!viewingFeedback.adminResponse && (
                <button
                  onClick={() => {
                    setSelectedFeedback(viewingFeedback);
                    setViewingFeedback(null);
                    setResponseText("");
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-stone-200 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                >
                  <Reply className="h-4 w-4" />
                  Respond to Feedback
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Respond Modal ── */}
      {selectedFeedback && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 dark:bg-stone-900">
            <h3 className="text-lg font-semibold text-stone-900 dark:text-white">Respond to Feedback</h3>
            <p className="mt-2 text-sm text-stone-500">From: {selectedFeedback.user.name}</p>
            <div className="mt-4">
              <textarea
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                rows={4}
                className="w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                placeholder="Write your response..."
              />
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => { setSelectedFeedback(null); setResponseText(""); }}
                className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                onClick={handleRespond}
                disabled={submitting || !responseText.trim()}
                className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
              >
                <Check className="h-4 w-4" />
                {submitting ? "Sending..." : "Send Response"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Add Feedback Modal (unchanged) ── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4">
          <div className="mx-auto my-8 w-full max-w-lg rounded-xl bg-white p-6 dark:bg-stone-900">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-stone-900 dark:text-white">Add Feedback / Testimonial</h3>
              <button
                onClick={() => { setShowAddModal(false); resetForm(); }}
                className="rounded-lg p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="h-5 w-5 text-stone-500" />
              </button>
            </div>

            <div className="space-y-4">
              {/* User Search */}
              <div ref={userSearchRef} className="relative">
                <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                  User <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={userSearchQuery}
                    onChange={(e) => {
                      setUserSearchQuery(e.target.value);
                      setSelectedUser(null);
                      setFormData((prev) => ({ ...prev, userId: "" }));
                    }}
                    placeholder="Search by name or email..."
                    className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                  />
                  {searchingUsers && (
                    <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-stone-400" />
                  )}
                </div>
                {selectedUser && (
                  <p className="mt-1 text-xs text-green-600 dark:text-green-400">✓ {selectedUser.name} selected</p>
                )}
                {showUserDropdown && userSearchResults.length > 0 && (
                  <div className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-stone-200 bg-white shadow-lg dark:border-stone-700 dark:bg-stone-800">
                    {userSearchResults.map((user) => (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => selectUser(user)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-stone-50 dark:hover:bg-stone-700"
                      >
                        <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-sm font-medium text-white">
                          {user.avatarUrl ? (
                            <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" />
                          ) : (
                            user.name.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-stone-900 dark:text-white">{user.name}</p>
                          <p className="text-xs text-stone-500">{user.email} • {user.role}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* User Type */}
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                  User Type <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.testimonialType}
                  onChange={(e) => setFormData((prev) => ({ ...prev, testimonialType: e.target.value as "learner" | "mentor" }))}
                  className={inputClass()}
                >
                  <option value="learner">Learner</option>
                  <option value="mentor">Mentor</option>
                </select>
              </div>

              {/* Feedback Category */}
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Feedback Category <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value as "" | "feedback" | "testimonial" }))}
                  className={inputClass(!formData.category && submitting)}
                >
                  <option value="">Select category</option>
                  <option value="feedback">Feedback</option>
                  <option value="testimonial">Testimonial</option>
                </select>
                <p className="mt-1 text-xs text-stone-500">
                  {formData.category === "testimonial"
                    ? "Testimonials can be published publicly on your site."
                    : formData.category === "feedback"
                    ? "Feedback is for internal use only."
                    : "Choose whether this is internal feedback or a public testimonial."}
                </p>
              </div>

              {/* Feedback Type and Target */}
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                    Feedback For <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData((prev) => ({ ...prev, type: e.target.value as "course" | "session", targetId: "" }))}
                    className={inputClass()}
                  >
                    <option value="course">Course</option>
                    <option value="session">Session</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                    {formData.type === "course" ? "Course" : "Session"} <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.targetId}
                    onChange={(e) => setFormData((prev) => ({ ...prev, targetId: e.target.value }))}
                    className={inputClass()}
                  >
                    <option value="">Select {formData.type}</option>
                    {formData.type === "course"
                      ? courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)
                      : sessions.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                  </select>
                </div>
              </div>

              {/* NPS Score */}
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                  NPS Score (0–10) <span className="font-normal text-stone-400">(optional)</span>
                </label>
                <input
                  type="number" min="0" max="10"
                  value={formData.npsScore}
                  onChange={(e) => setFormData((prev) => ({ ...prev, npsScore: e.target.value }))}
                  className={inputClass()}
                  placeholder="Enter a score from 0 to 10"
                />
              </div>

              {/* Comment */}
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Feedback Text <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.comment}
                  onChange={(e) => setFormData((prev) => ({ ...prev, comment: e.target.value }))}
                  rows={4}
                  className={inputClass()}
                  placeholder="Enter feedback or testimonial text..."
                />
              </div>

              {/* LinkedIn URL */}
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">
                  LinkedIn Profile URL <span className="text-stone-400 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={formData.linkedinUrl}
                  onChange={(e) => setFormData((prev) => ({ ...prev, linkedinUrl: e.target.value }))}
                  className={inputClass()}
                  placeholder="https://linkedin.com/in/..."
                />
              </div>

              {/* Publish toggle — testimonials only */}
              {formData.category === "testimonial" && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, isPublished: !prev.isPublished }))}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      formData.isPublished ? "bg-green-500" : "bg-stone-200 dark:bg-stone-700"
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        formData.isPublished ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                  <span className="text-sm text-stone-700 dark:text-stone-300">Publish immediately</span>
                </div>
              )}
            </div>

            {missingFields.length > 0 && (
              <p className="mt-4 text-xs text-red-500">Required: {missingFields.join(", ")}</p>
            )}

            <div className="mt-3 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => { setShowAddModal(false); resetForm(); }}
                className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitFeedback}
                disabled={submitting || !isFormValid}
                className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
              >
                {submitting ? "Creating..." : "Create Feedback"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
