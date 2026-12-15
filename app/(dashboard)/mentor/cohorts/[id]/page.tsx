"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Users,
  BookOpen,
  Calendar,
  TrendingUp,
  Clock,
  AlertTriangle,
  CheckCircle,
  BarChart3,
  UserPlus,
  Search,
  X,
  Check,
  Loader2,
} from "lucide-react";

interface Learner {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  progress: number;
  score: number;
  status: string;
  enrolledAt: string;
}

interface Assignment {
  id: string;
  title: string;
  dueDate: string;
  maxScore: number;
  submissionsCount: number;
  gradedCount: number;
}

interface LiveSession {
  id: string;
  title: string;
  scheduledAt: string;
  duration: number;
  status: string;
  attendeeCount: number;
}

interface CohortDetail {
  id: string;
  name: string;
  status: string;
  startDate: string;
  endDate: string;
  course: {
    id: string;
    title: string;
    description: string | null;
    modules: { id: string; title: string; order: number }[];
  };
  learners: Learner[];
  assignments: Assignment[];
  liveSessions: LiveSession[];
  stats: {
    learnerCount: number;
    assignmentCount: number;
    sessionCount: number;
    announcementCount: number;
    avgProgress: number;
    avgScore: number;
    completionRate: number;
    attendanceRate: number;
    activeLearnersCount: number;
    atRiskLearnersCount: number;
  };
}

export default function CohortDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [cohort, setCohort] = useState<CohortDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"learners" | "assignments" | "sessions">(
    "learners"
  );

  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [enrollEmail, setEnrollEmail] = useState("");
  const [learnerSearch, setLearnerSearch] = useState("");
  const [searchResults, setSearchResults] = useState<{ id: string; name: string; email: string }[]>([]);
  const [selectedLearnerIds, setSelectedLearnerIds] = useState<string[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState("");

  useEffect(() => {
    if (params.id) {
      fetchCohort();
    }
  }, [params.id]);

  const fetchCohort = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/mentor/cohorts/${params.id}`);
      if (!res.ok) throw new Error("Failed to fetch cohort");
      const data = await res.json();
      setCohort(data);
    } catch (error) {
      console.error("Failed to fetch cohort:", error);
    } finally {
      setLoading(false);
    }
  };

  const searchLearners = useCallback(async (query: string) => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      setSearchLoading(true);
      const res = await fetch(`/api/mentor/learners/search?search=${encodeURIComponent(query)}&cohortId=${params.id}`);
      if (res.ok) {
        const data = await res.json();
        const learners = Array.isArray(data) ? data : data.data || [];
        const enrolledIds = new Set(cohort?.learners.map((l) => l.id) || []);
        setSearchResults(learners.filter((l: { id: string }) => !enrolledIds.has(l.id)));
      }
    } catch {
      // ignore
    } finally {
      setSearchLoading(false);
    }
  }, [cohort, params.id]);

  useEffect(() => {
    const timer = setTimeout(() => searchLearners(learnerSearch), 300);
    return () => clearTimeout(timer);
  }, [learnerSearch, searchLearners]);

  const toggleLearnerSelection = (id: string) => {
    setSelectedLearnerIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleEnrollLearners = async () => {
    setEnrollError("");
    if (selectedLearnerIds.length > 0) {
      try {
        setEnrolling(true);
        const res = await fetch(`/api/mentor/cohorts/${params.id}/enroll`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ learnerIds: selectedLearnerIds }),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to enroll learners");
        }
        closeEnrollModal();
        await fetchCohort();
      } catch (err) {
        setEnrollError(err instanceof Error ? err.message : "Failed to enroll learners");
      } finally {
        setEnrolling(false);
      }
    } else if (enrollEmail) {
      try {
        setEnrolling(true);
        const res = await fetch(`/api/mentor/cohorts/${params.id}/enroll`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: enrollEmail }),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to enroll learner");
        }
        closeEnrollModal();
        await fetchCohort();
      } catch (err) {
        setEnrollError(err instanceof Error ? err.message : "Failed to enroll learner");
      } finally {
        setEnrolling(false);
      }
    } else {
      setEnrollError("Search and select learners, or enter an email address");
    }
  };

  const closeEnrollModal = () => {
    setShowEnrollModal(false);
    setEnrollEmail("");
    setLearnerSearch("");
    setSearchResults([]);
    setSelectedLearnerIds([]);
    setEnrollError("");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "on_track":
      case "ahead":
        return "text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400";
      case "at_risk":
        return "text-red-600 bg-red-100 dark:bg-red-900/30 dark:text-red-400";
      default:
        return "text-gray-600 bg-gray-100 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-48 rounded bg-stone-200 dark:bg-stone-800" />
        <div className="h-32 rounded-xl bg-stone-200 dark:bg-stone-800" />
        <div className="h-96 rounded-xl bg-stone-200 dark:bg-stone-800" />
      </div>
    );
  }

  if (!cohort) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-stone-900 dark:text-white">
          Cohort not found
        </h2>
        <button
          onClick={() => router.back()}
          className="mt-4 text-blue-600 hover:underline"
        >
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.back()}
          className="rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
            {cohort.name}
          </h1>
          <p className="text-stone-500 dark:text-stone-400">
            {cohort.course.title}
          </p>
        </div>
        <Link
          href={`/mentor/cohorts/${cohort.id}/analytics`}
          className="ml-auto rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
        >
          <BarChart3 className="mr-2 inline-block h-4 w-4" />
          View Analytics
        </Link>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
              <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {cohort.stats.learnerCount}
              </p>
              <p className="text-sm text-stone-500">Learners</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/30">
              <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {cohort.stats.avgProgress.toFixed(0)}%
              </p>
              <p className="text-sm text-stone-500">Avg Progress</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-900/30">
              <Calendar className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {cohort.stats.attendanceRate.toFixed(0)}%
              </p>
              <p className="text-sm text-stone-500">Attendance</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-red-100 p-2 dark:bg-red-900/30">
              <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">
                {cohort.stats.atRiskLearnersCount}
              </p>
              <p className="text-sm text-stone-500">At Risk</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-stone-200 dark:border-stone-800">
        <nav className="-mb-px flex space-x-8">
          {["learners", "assignments", "sessions"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as typeof activeTab)}
              className={`border-b-2 pb-4 pt-2 text-sm font-medium capitalize transition-colors ${
                activeTab === tab
                  ? "border-stone-900 text-stone-900 dark:border-white dark:text-white"
                  : "border-transparent text-stone-500 hover:border-stone-300 hover:text-stone-700 dark:hover:text-stone-300"
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === "learners" && (
        <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-stone-800">
            <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
              Learners ({cohort.learners.length})
            </h2>
            <button
              onClick={() => setShowEnrollModal(true)}
              className="flex items-center gap-2 rounded-lg bg-stone-100 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
            >
              <UserPlus className="h-4 w-4" />
              Enroll Learner
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-200 dark:border-stone-800">
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Learner
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Progress
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Score
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {cohort.learners.map((learner) => (
                  <tr
                    key={learner.id}
                    className="border-b border-stone-100 dark:border-stone-800"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-stone-200 dark:bg-stone-700">
                          {learner.avatarUrl ? (
                            <img
                              src={learner.avatarUrl}
                              alt={learner.name}
                              className="h-10 w-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-medium text-stone-600 dark:text-stone-300">
                              {learner.name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-stone-900 dark:text-white">
                            {learner.name}
                          </p>
                          <p className="text-sm text-stone-500">{learner.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                          <div
                            className="h-full rounded-full bg-blue-500"
                            style={{ width: `${learner.progress}%` }}
                          />
                        </div>
                        <span className="text-sm text-stone-600 dark:text-stone-300">
                          {learner.progress.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-stone-900 dark:text-white">
                        {learner.score.toFixed(0)}%
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(learner.status)}`}
                      >
                        {learner.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <Link
                        href={`/mentor/learners/${learner.id}?cohortId=${cohort.id}`}
                        className="text-sm font-medium text-blue-600 hover:underline"
                      >
                        View Progress
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "assignments" && (
        <div className="space-y-4">
          {cohort.assignments.map((assignment) => (
            <div
              key={assignment.id}
              className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-stone-900 dark:text-white">
                    {assignment.title}
                  </h3>
                  <p className="text-sm text-stone-500">
                    Due: {new Date(assignment.dueDate).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm text-stone-500">Submissions</p>
                    <p className="font-medium text-stone-900 dark:text-white">
                      {assignment.gradedCount} / {assignment.submissionsCount} graded
                    </p>
                  </div>
                  <Link
                    href={`/mentor/assignments/${assignment.id}`}
                    className="rounded-lg bg-stone-100 px-3 py-2 text-sm font-medium text-stone-900 hover:bg-stone-200 dark:bg-stone-800 dark:text-white dark:hover:bg-stone-700"
                  >
                    View
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === "sessions" && (
        <div className="space-y-4">
          {cohort.liveSessions.map((session) => (
            <div
              key={session.id}
              className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`rounded-lg p-2 ${
                      session.status === "completed"
                        ? "bg-green-100 dark:bg-green-900/30"
                        : session.status === "in_progress"
                          ? "bg-blue-100 dark:bg-blue-900/30"
                          : "bg-stone-100 dark:bg-stone-800"
                    }`}
                  >
                    {session.status === "completed" ? (
                      <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                    ) : (
                      <Clock className="h-5 w-5 text-stone-600 dark:text-stone-400" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-medium text-stone-900 dark:text-white">
                      {session.title}
                    </h3>
                    <p className="text-sm text-stone-500">
                      {new Date(session.scheduledAt).toLocaleString()} -{" "}
                      {session.duration} min
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-stone-500">Attendance</p>
                  <p className="font-medium text-stone-900 dark:text-white">
                    {session.attendeeCount} / {cohort.stats.learnerCount}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Enroll Modal */}
      {showEnrollModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 dark:bg-stone-900">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
                Enroll Learners
              </h3>
              <button
                onClick={closeEnrollModal}
                className="rounded-lg p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="h-5 w-5 text-stone-500" />
              </button>
            </div>

            {enrollError && (
              <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-400">
                {enrollError}
              </div>
            )}

            <div className="mt-4">
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Search Learners
              </label>
              <div className="relative mt-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={learnerSearch}
                  onChange={(e) => setLearnerSearch(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 py-2 pl-10 pr-4 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                  placeholder="Search by name or email..."
                />
              </div>

              {searchLoading && (
                <div className="mt-2 flex items-center gap-2 text-sm text-stone-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Searching...
                </div>
              )}
              {searchResults.length > 0 && (
                <div className="mt-2 max-h-48 overflow-y-auto rounded-lg border border-stone-200 dark:border-stone-700">
                  {searchResults.map((learner) => (
                    <button
                      key={learner.id}
                      onClick={() => toggleLearnerSelection(learner.id)}
                      className={`flex w-full items-center gap-3 px-4 py-2 text-left transition-colors ${
                        selectedLearnerIds.includes(learner.id)
                          ? "bg-blue-50 dark:bg-blue-900/20"
                          : "hover:bg-stone-50 dark:hover:bg-stone-800"
                      }`}
                    >
                      <div className={`flex h-5 w-5 items-center justify-center rounded border ${
                        selectedLearnerIds.includes(learner.id)
                          ? "border-blue-500 bg-blue-500 text-white"
                          : "border-stone-300 dark:border-stone-600"
                      }`}>
                        {selectedLearnerIds.includes(learner.id) && (
                          <Check className="h-3 w-3" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-stone-900 dark:text-white truncate">
                          {learner.name}
                        </p>
                        <p className="text-xs text-stone-500 truncate">{learner.email}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {learnerSearch.length >= 2 && !searchLoading && searchResults.length === 0 && (
                <p className="mt-2 text-sm text-stone-500">No learners found</p>
              )}
            </div>

            {selectedLearnerIds.length > 0 && (
              <div className="mt-3">
                <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
                  {selectedLearnerIds.length} learner{selectedLearnerIds.length > 1 ? "s" : ""} selected
                </p>
              </div>
            )}

            <div className="my-4 flex items-center gap-3">
              <div className="flex-1 border-t border-stone-200 dark:border-stone-700" />
              <span className="text-xs text-stone-400">or enroll by email</span>
              <div className="flex-1 border-t border-stone-200 dark:border-stone-700" />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Learner Email
              </label>
              <input
                type="email"
                value={enrollEmail}
                onChange={(e) => setEnrollEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
                placeholder="learner@example.com"
                disabled={selectedLearnerIds.length > 0}
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={closeEnrollModal}
                className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                onClick={handleEnrollLearners}
                disabled={enrolling || (selectedLearnerIds.length === 0 && !enrollEmail)}
                className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
              >
                {enrolling && <Loader2 className="h-4 w-4 animate-spin" />}
                {enrolling ? "Enrolling..." : selectedLearnerIds.length > 0
                  ? `Enroll ${selectedLearnerIds.length} Learner${selectedLearnerIds.length > 1 ? "s" : ""}`
                  : "Enroll"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
