"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Users,
  Calendar,
  FileText,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Download,
  ArrowUpDown,
  Filter,
  Search,
} from "lucide-react";

// ===== TYPES =====
interface LearnerPerformance {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  progress: number;
  score: number;
  status: string;
  attendance: {
    attended: number;
    total: number;
    percentage: number;
  };
  assignments: {
    submitted: number;
    graded: number;
    pending: number;
    missing: number;
    total: number;
    avgScore: number | null;
    avgPercentage: number | null;
    completionRate: number;
    lateSubmissions: number;
  };
}

interface SessionData {
  id: string;
  title: string;
  scheduledAt: string;
  duration: number;
  status: string;
  totalLearners: number;
  attendanceCount: number;
  attendanceRate: number;
}

interface AssignmentData {
  id: string;
  title: string;
  dueDate: string;
  maxScore: number;
  submissionType: string;
  totalLearners: number;
  submissionsCount: number;
  gradedCount: number;
  pendingCount: number;
  missingCount: number;
  avgScore: number | null;
  submissionRate: number;
}

interface AnalyticsData {
  cohort: {
    id: string;
    name: string;
    status: string;
    startDate: string;
    endDate: string;
    courseName: string;
  };
  metrics: {
    totalLearners: number;
    totalSessions: number;
    totalAssignments: number;
    avgAttendance: number;
    avgAssignmentCompletion: number;
    avgScore: number;
    avgProgress: number;
    atRiskCount: number;
    onTrackCount: number;
    aheadCount: number;
  };
  progressDistribution: Record<string, number>;
  statusDistribution: Record<string, number>;
  learners: LearnerPerformance[];
  sessions: SessionData[];
  assignments: AssignmentData[];
  attendanceGrid: Record<string, Record<string, { attended: boolean; joinedAt: string | null; duration: number | null }>>;
  assignmentGrid: Record<string, Record<string, { submissionId: string | null; score: number | null; maxScore: number; percentage: number | null; status: string | null; submittedAt: string | null; isLate: boolean }>>;
}

type SortField = "name" | "attendance" | "assignments" | "score" | "status";
type SortOrder = "asc" | "desc";

// ===== MAIN COMPONENT =====
export default function CohortAnalyticsPage() {
  const params = useParams();
  const router = useRouter();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "learners" | "attendance" | "assignments">("overview");

  // Filters and sorting
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");

  useEffect(() => {
    if (params.id) {
      fetchAnalytics();
    }
  }, [params.id]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/mentor/cohorts/${params.id}/analytics`);
      if (!res.ok) throw new Error("Failed to fetch analytics");
      const responseData = await res.json();
      setData(responseData);
    } catch (error) {
      console.error("Failed to fetch analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  // Filtered and sorted learners
  const filteredLearners = useMemo(() => {
    if (!data) return [];

    let filtered = data.learners.filter((learner) => {
      const matchesSearch = learner.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           learner.email.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = !statusFilter || learner.status === statusFilter;
      return matchesSearch && matchesStatus;
    });

    // Sort
    filtered.sort((a, b) => {
      let aVal: any, bVal: any;

      switch (sortField) {
        case "name":
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case "attendance":
          aVal = a.attendance.percentage;
          bVal = b.attendance.percentage;
          break;
        case "assignments":
          aVal = a.assignments.completionRate;
          bVal = b.assignments.completionRate;
          break;
        case "score":
          aVal = a.score;
          bVal = b.score;
          break;
        case "status":
          aVal = a.status;
          bVal = b.status;
          break;
        default:
          return 0;
      }

      if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
      if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [data, searchQuery, statusFilter, sortField, sortOrder]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const exportToCSV = () => {
    if (!data) return;

    const headers = [
      "Name",
      "Email",
      "Status",
      "Progress %",
      "Avg Score",
      "Attendance %",
      "Attended Sessions",
      "Total Sessions",
      "Assignments Submitted",
      "Assignments Graded",
      "Assignments Pending",
      "Assignments Missing",
      "Late Submissions",
      "Assignment Completion %",
      "Assignment Avg %",
    ];

    const rows = data.learners.map((learner) => [
      learner.name,
      learner.email,
      learner.status,
      learner.progress.toFixed(1),
      learner.score.toFixed(1),
      learner.attendance.percentage.toFixed(1),
      learner.attendance.attended,
      learner.attendance.total,
      learner.assignments.submitted,
      learner.assignments.graded,
      learner.assignments.pending,
      learner.assignments.missing,
      learner.assignments.lateSubmissions,
      learner.assignments.completionRate.toFixed(1),
      learner.assignments.avgPercentage?.toFixed(1) || "N/A",
    ]);

    const csvContent = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${data.cohort.name}_performance_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "on_track":
        return "text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400";
      case "ahead":
        return "text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400";
      case "at_risk":
        return "text-red-600 bg-red-100 dark:bg-red-900/30 dark:text-red-400";
      default:
        return "text-gray-600 bg-gray-100 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-stone-900 border-t-transparent dark:border-white" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="text-stone-500">Failed to load analytics data</p>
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
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href={`/mentor/cohorts/${data.cohort.id}`}
          className="rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
            {data.cohort.name} - Performance Analytics
          </h1>
          <p className="text-stone-500 dark:text-stone-400">
            {data.cohort.courseName}
          </p>
        </div>
        <button
          onClick={exportToCSV}
          className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-stone-200 dark:border-stone-800">
        <nav className="-mb-px flex space-x-8">
          {[
            { key: "overview", label: "Overview" },
            { key: "learners", label: "Learner Performance" },
            { key: "attendance", label: "Attendance Matrix" },
            { key: "assignments", label: "Assignment Matrix" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as typeof activeTab)}
              className={`border-b-2 pb-4 pt-2 text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? "border-stone-900 text-stone-900 dark:border-white dark:text-white"
                  : "border-transparent text-stone-500 hover:border-stone-300 hover:text-stone-700 dark:hover:text-stone-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Key Metrics Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
                  <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-stone-900 dark:text-white">
                    {data.metrics.totalLearners}
                  </p>
                  <p className="text-sm text-stone-500">Total Learners</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/30">
                  <Calendar className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-stone-900 dark:text-white">
                    {data.metrics.avgAttendance.toFixed(0)}%
                  </p>
                  <p className="text-sm text-stone-500">Avg Attendance</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-900/30">
                  <FileText className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-stone-900 dark:text-white">
                    {data.metrics.avgAssignmentCompletion.toFixed(0)}%
                  </p>
                  <p className="text-sm text-stone-500">Assignments Completion</p>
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
                    {data.metrics.atRiskCount}
                  </p>
                  <p className="text-sm text-stone-500">At Risk</p>
                </div>
              </div>
            </div>
          </div>

          {/* Status Distribution */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
              <h3 className="mb-4 text-lg font-semibold text-stone-900 dark:text-white">
                Learner Status Distribution
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full bg-green-500" />
                    <span className="text-sm text-stone-600 dark:text-stone-400">On Track</span>
                  </div>
                  <span className="font-medium text-stone-900 dark:text-white">
                    {data.statusDistribution.on_track} ({((data.statusDistribution.on_track / data.metrics.totalLearners) * 100).toFixed(0)}%)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full bg-blue-500" />
                    <span className="text-sm text-stone-600 dark:text-stone-400">Ahead</span>
                  </div>
                  <span className="font-medium text-stone-900 dark:text-white">
                    {data.statusDistribution.ahead} ({((data.statusDistribution.ahead / data.metrics.totalLearners) * 100).toFixed(0)}%)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full bg-red-500" />
                    <span className="text-sm text-stone-600 dark:text-stone-400">At Risk</span>
                  </div>
                  <span className="font-medium text-stone-900 dark:text-white">
                    {data.statusDistribution.at_risk} ({((data.statusDistribution.at_risk / data.metrics.totalLearners) * 100).toFixed(0)}%)
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
              <h3 className="mb-4 text-lg font-semibold text-stone-900 dark:text-white">
                Progress Distribution
              </h3>
              <div className="space-y-3">
                {Object.entries(data.progressDistribution).map(([range, count]) => (
                  <div key={range} className="flex items-center justify-between">
                    <span className="text-sm text-stone-600 dark:text-stone-400">{range}%</span>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-32 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                        <div
                          className="h-full rounded-full bg-blue-500"
                          style={{ width: `${(count / data.metrics.totalLearners) * 100}%` }}
                        />
                      </div>
                      <span className="w-12 text-right font-medium text-stone-900 dark:text-white">
                        {count}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "learners" && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or email..."
                className="w-full rounded-lg border border-stone-200 py-2 pl-10 pr-4 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-stone-200 px-4 py-2 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
            >
              <option value="">All Status</option>
              <option value="on_track">On Track</option>
              <option value="ahead">Ahead</option>
              <option value="at_risk">At Risk</option>
            </select>
          </div>

          {/* Learners Table */}
          <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-200 dark:border-stone-800">
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => toggleSort("name")}
                      className="flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-stone-900 dark:hover:text-white"
                    >
                      Learner
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => toggleSort("attendance")}
                      className="flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-stone-900 dark:hover:text-white"
                    >
                      Attendance
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => toggleSort("assignments")}
                      className="flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-stone-900 dark:hover:text-white"
                    >
                      Assignments
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => toggleSort("score")}
                      className="flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-stone-900 dark:hover:text-white"
                    >
                      Avg Score
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => toggleSort("status")}
                      className="flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-stone-900 dark:hover:text-white"
                    >
                      Status
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-stone-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredLearners.map((learner) => (
                  <tr
                    key={learner.id}
                    className="border-b border-stone-100 hover:bg-stone-50 dark:border-stone-800 dark:hover:bg-stone-800/50"
                  >
                    <td className="px-4 py-3">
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
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <span className="font-medium text-stone-900 dark:text-white">
                          {learner.attendance.percentage.toFixed(0)}%
                        </span>
                        <span className="text-xs text-stone-500">
                          {learner.attendance.attended}/{learner.attendance.total} sessions
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <span className="font-medium text-stone-900 dark:text-white">
                          {learner.assignments.completionRate.toFixed(0)}%
                        </span>
                        <span className="text-xs text-stone-500">
                          {learner.assignments.graded} graded, {learner.assignments.pending} pending, {learner.assignments.missing} missing
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-stone-900 dark:text-white">
                        {learner.assignments.avgPercentage?.toFixed(0) || ""}%
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(learner.status)}`}>
                        {learner.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/mentor/learners/${learner.id}?cohortId=${data.cohort.id}`}
                        className="text-sm font-medium text-blue-600 hover:underline"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "attendance" && (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
            <div className="min-w-max">
              <div className="flex border-b border-stone-200 bg-stone-50 dark:border-stone-800 dark:bg-stone-800/50">
                <div className="sticky left-0 z-10 w-64 border-r border-stone-200 bg-stone-50 px-4 py-3 dark:border-stone-800 dark:bg-stone-800/50">
                  <span className="text-sm font-medium text-stone-500">Learner</span>
                </div>
                {data.sessions.map((session) => (
                  <div key={session.id} className="w-32 px-4 py-3">
                    <p className="truncate text-sm font-medium text-stone-900 dark:text-white" title={session.title}>
                      {session.title}
                    </p>
                    <p className="text-xs text-stone-500">
                      {new Date(session.scheduledAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
                <div className="w-32 px-4 py-3">
                  <span className="text-sm font-medium text-stone-500">Total</span>
                </div>
              </div>
              {data.learners.map((learner) => (
                <div key={learner.id} className="flex border-b border-stone-100 dark:border-stone-800">
                  <div className="sticky left-0 z-10 w-64 border-r border-stone-200 bg-white px-4 py-3 dark:border-stone-800 dark:bg-stone-900">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-stone-200 dark:bg-stone-700">
                        {learner.avatarUrl ? (
                          <img
                            src={learner.avatarUrl}
                            alt={learner.name}
                            className="h-8 w-8 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium text-stone-600 dark:text-stone-300">
                            {learner.name.charAt(0)}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-stone-900 dark:text-white" title={learner.name}>
                          {learner.name}
                        </p>
                      </div>
                    </div>
                  </div>
                  {data.sessions.map((session) => {
                    const attendance = data.attendanceGrid[learner.id]?.[session.id];
                    return (
                      <div key={session.id} className="flex w-32 items-center justify-center px-4 py-3">
                        {attendance?.attended ? (
                          <CheckCircle className="h-5 w-5 text-green-600" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-400" />
                        )}
                      </div>
                    );
                  })}
                  <div className="flex w-32 items-center justify-center px-4 py-3">
                    <span className={`text-sm font-medium ${
                      learner.attendance.percentage >= 75
                        ? "text-green-600"
                        : learner.attendance.percentage >= 50
                        ? "text-yellow-600"
                        : "text-red-600"
                    }`}>
                      {learner.attendance.attended}/{learner.attendance.total}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "assignments" && (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
            <div className="min-w-max">
              <div className="flex border-b border-stone-200 bg-stone-50 dark:border-stone-800 dark:bg-stone-800/50">
                <div className="sticky left-0 z-10 w-64 border-r border-stone-200 bg-stone-50 px-4 py-3 dark:border-stone-800 dark:bg-stone-800/50">
                  <span className="text-sm font-medium text-stone-500">Learner</span>
                </div>
                {data.assignments.map((assignment) => (
                  <div key={assignment.id} className="w-40 px-4 py-3">
                    <p className="truncate text-sm font-medium text-stone-900 dark:text-white" title={assignment.title}>
                      {assignment.title}
                    </p>
                    <p className="text-xs text-stone-500">
                      Max: {assignment.maxScore}
                    </p>
                  </div>
                ))}
                <div className="w-32 px-4 py-3">
                  <span className="text-sm font-medium text-stone-500">Avg %</span>
                </div>
              </div>
              {data.learners.map((learner) => (
                <div key={learner.id} className="flex border-b border-stone-100 dark:border-stone-800">
                  <div className="sticky left-0 z-10 w-64 border-r border-stone-200 bg-white px-4 py-3 dark:border-stone-800 dark:bg-stone-900">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-stone-200 dark:bg-stone-700">
                        {learner.avatarUrl ? (
                          <img
                            src={learner.avatarUrl}
                            alt={learner.name}
                            className="h-8 w-8 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium text-stone-600 dark:text-stone-300">
                            {learner.name.charAt(0)}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-stone-900 dark:text-white" title={learner.name}>
                          {learner.name}
                        </p>
                      </div>
                    </div>
                  </div>
                  {data.assignments.map((assignment) => {
                    const submission = data.assignmentGrid[learner.id]?.[assignment.id];
                    return (
                      <div key={assignment.id} className="flex w-40 items-center justify-center px-4 py-3">
                        {submission?.status === "graded" && submission.percentage !== null ? (
                          <span className={`text-sm font-medium ${
                            submission.percentage >= 75
                              ? "text-green-600"
                              : submission.percentage >= 50
                              ? "text-yellow-600"
                              : "text-red-600"
                          }`}>
                            {submission.percentage.toFixed(0)}%
                            {submission.isLate && <span className="ml-1 text-xs text-red-500">L</span>}
                          </span>
                        ) : submission?.status === "pending_review" ? (
                          <span className="text-xs text-yellow-600">Pending</span>
                        ) : submission?.submittedAt ? (
                          <span className="text-xs text-blue-600">Submitted</span>
                        ) : (
                          <span className="text-xs text-stone-400"></span>
                        )}
                      </div>
                    );
                  })}
                  <div className="flex w-32 items-center justify-center px-4 py-3">
                    <span className={`text-sm font-medium ${
                      learner.assignments.avgPercentage && learner.assignments.avgPercentage >= 75
                        ? "text-green-600"
                        : learner.assignments.avgPercentage && learner.assignments.avgPercentage >= 50
                        ? "text-yellow-600"
                        : "text-red-600"
                    }`}>
                      {learner.assignments.avgPercentage?.toFixed(0) || ""}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg bg-stone-100 p-4 dark:bg-stone-800">
            <p className="text-sm text-stone-600 dark:text-stone-400">
              <span className="font-medium">Legend:</span> Percentage shown for graded assignments.
              <span className="ml-2 text-red-500">L</span> = Late submission
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
