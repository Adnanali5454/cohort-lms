"use client";

import {
  Users,
  BookOpen,
  GraduationCap,
  BarChart3,
  MessageSquare,
  Briefcase,
  Plus,
  Search,
  MoreVertical,
  Download,
  Star,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import type {
  AdminConsoleProps,
  User,
  Course,
  Cohort,
  Feedback,
  Placement,
} from "./types";

// =============================================================================
// Sub-components
// =============================================================================

function MetricCard({
  label,
  value,
  sublabel,
  icon: Icon,
  trend,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ElementType;
  trend?: { value: number; positive: boolean };
}) {
  return (
    <div className="rounded-xl border border-stone-200 bg-stone-50 p-5 dark:border-stone-800 dark:bg-stone-900">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-stone-500 dark:text-stone-400">{label}</p>
          <p className="mt-1 text-3xl font-bold text-neutral-900 dark:text-neutral-100">
            {value}
          </p>
          {sublabel && (
            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
              {sublabel}
            </p>
          )}
          {trend && (
            <p
              className={`mt-2 flex items-center gap-1 text-sm ${
                trend.positive ? "text-green-600" : "text-red-600"
              }`}
            >
              <TrendingUp
                className={`h-4 w-4 ${!trend.positive && "rotate-180"}`}
              />
              {trend.positive ? "+" : "-"}
              {Math.abs(trend.value)}% from last month
            </p>
          )}
        </div>
        <div className="rounded-lg bg-stone-100 p-3 dark:bg-stone-800">
          <Icon className="h-6 w-6 text-stone-600 dark:text-stone-400" />
        </div>
      </div>
    </div>
  );
}

function DataTable<T extends { id: string }>({
  data,
  columns,
  onRowAction,
  actions,
}: {
  data: T[];
  columns: Array<{
    key: keyof T | string;
    label: string;
    render?: (item: T) => React.ReactNode;
  }>;
  onRowAction?: (id: string, action: string) => void;
  actions?: string[];
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  // Filter data based on search query
  const filteredData = data.filter((item) => {
    if (!searchQuery) return true;
    return columns.some((col) => {
      const value = (item as Record<string, unknown>)[col.key as string];
      return String(value ?? "").toLowerCase().includes(searchQuery.toLowerCase());
    });
  });

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-stone-200 bg-stone-50 py-2 pl-10 pr-4 text-sm text-neutral-900 placeholder-stone-500 focus:border-neutral-500 focus:outline-none focus:ring-1 focus:ring-neutral-500 dark:border-stone-700 dark:bg-stone-900 dark:text-neutral-100 dark:placeholder-stone-400"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-stone-200 dark:border-stone-800">
        <table className="w-full">
          <thead className="bg-stone-50 dark:bg-stone-800/50">
            <tr>
              {columns.map((col) => (
                <th
                  key={String(col.key)}
                  className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400"
                >
                  {col.label}
                </th>
              ))}
              {actions && actions.length > 0 && <th className="w-10 px-4 py-3"></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200 bg-stone-50 dark:divide-stone-800 dark:bg-stone-900">
            {filteredData.map((item) => (
              <tr
                key={item.id}
                className="hover:bg-stone-100 dark:hover:bg-stone-800/50"
              >
                {columns.map((col) => (
                  <td
                    key={String(col.key)}
                    className="whitespace-nowrap px-4 py-3 text-sm text-neutral-900 dark:text-neutral-100"
                  >
                    {col.render
                      ? col.render(item)
                      : String((item as Record<string, unknown>)[col.key as string] ?? "")}
                  </td>
                ))}
                {actions && actions.length > 0 && (
                  <td className="relative px-4 py-3">
                    <button
                      onClick={() => setOpenDropdown(openDropdown === item.id ? null : item.id)}
                      className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-800 dark:hover:text-stone-300"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                    {openDropdown === item.id && (
                      <div className="absolute right-4 top-full z-10 mt-1 min-w-[120px] rounded-lg border border-stone-200 bg-white py-1 shadow-lg dark:border-stone-700 dark:bg-stone-800">
                        {actions.map((action) => (
                          <button
                            key={action}
                            onClick={() => {
                              onRowAction?.(item.id, action);
                              setOpenDropdown(null);
                            }}
                            className={`block w-full px-4 py-2 text-left text-sm hover:bg-stone-100 dark:hover:bg-stone-700 ${
                              action === "Delete" || action === "Deactivate" || action === "Archive"
                                ? "text-red-600 dark:text-red-400"
                                : "text-neutral-900 dark:text-neutral-100"
                            }`}
                          >
                            {action}
                          </button>
                        ))}
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {filteredData.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length + (actions && actions.length > 0 ? 1 : 0)}
                  className="px-4 py-8 text-center text-sm text-stone-500"
                >
                  No results found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-4 w-4 ${
            star <= rating
              ? "fill-neutral-900 text-neutral-900 dark:fill-neutral-100 dark:text-neutral-100"
              : "text-stone-300 dark:text-stone-600"
          }`}
        />
      ))}
    </div>
  );
}

// =============================================================================
// Main Component
// =============================================================================

export function AdminConsole({
  currentUser,
  users,
  courses,
  cohorts,
  feedback,
  placements,
  reports,
  onCreateUser,
  onEditUser,
  onDeactivateUser,
  onActivateUser,
  onCreateCourse,
  onEditCourse,
  onArchiveCourse,
  onPublishCourse,
  onCreateCohort,
  onEditCohort,
  onViewCohort,
  onArchiveCohort,
  onAddPlacement,
  onEditPlacement,
  onDeletePlacement,
  onExportReport,
  isExportingReport,
}: AdminConsoleProps) {
  const [activeTab, setActiveTab] = useState<
    "overview" | "users" | "courses" | "cohorts" | "feedback" | "placements"
  >("overview");

  const tabs = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "users", label: "Users", icon: Users },
    { id: "courses", label: "Courses", icon: BookOpen },
    { id: "cohorts", label: "Cohorts", icon: GraduationCap },
    { id: "feedback", label: "Feedback", icon: MessageSquare },
    { id: "placements", label: "Placements", icon: Briefcase },
  ] as const;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className=" bg-stone-50 dark:bg-stone-950">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
              Admin Console
            </h1>
            <p className="mt-1 text-stone-500 dark:text-stone-400">
              Manage your organization&apos;s learning platform
            </p>
          </div>
          <button
            onClick={() => onExportReport?.("all", "csv")}
            disabled={isExportingReport}
            className="flex items-center gap-2 rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-800"
          >
            {isExportingReport ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-stone-400 border-t-stone-700 dark:border-stone-600 dark:border-t-stone-300" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {isExportingReport ? "Exporting..." : "Export Report"}
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="mb-6 flex gap-1 overflow-x-auto rounded-lg border border-stone-200 bg-stone-50 p-1 dark:border-stone-800 dark:bg-stone-900">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                    : "text-stone-600 hover:text-neutral-900 dark:text-stone-400 dark:hover:text-neutral-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Metrics Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCard
                label="Total Users"
                value={reports.overview.totalUsers}
                sublabel={`${reports.overview.totalLearners} learners`}
                icon={Users}
              />
              <MetricCard
                label="Active Courses"
                value={reports.overview.activeCourses}
                icon={BookOpen}
              />
              <MetricCard
                label="Active Cohorts"
                value={reports.overview.activeCohorts}
                icon={GraduationCap}
              />
              <MetricCard
                label="Total Placements"
                value={reports.overview.totalPlacements}
                icon={Briefcase}
              />
            </div>

            {/* Completion Metrics */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-5 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  Avg Completion Rate
                </p>
                <p className="mt-1 text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                  {reports.completionMetrics.averageCompletionRate}%
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-5 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  Avg Attendance (30d)
                </p>
                <p className="mt-1 text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                  {reports.completionMetrics.averageAttendance}%
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-5 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  Avg NPS (30d)
                </p>
                <p className="mt-1 text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                  {reports.completionMetrics.averageNps}
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-5 dark:border-stone-800 dark:bg-stone-900">
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  Avg CSAT (30d)
                </p>
                <p className="mt-1 text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                  {reports.completionMetrics.averageCsat}/10
                </p>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-6 dark:border-stone-800 dark:bg-stone-900">
                <h3 className="mb-4 font-semibold text-neutral-900 dark:text-neutral-100">
                  Recent Feedback
                </h3>
                <div className="space-y-4">
                  {feedback.slice(0, 3).map((fb) => (
                    <div
                      key={fb.id}
                      className="border-b border-stone-100 pb-4 last:border-0 dark:border-stone-800"
                    >
                      <div className="mb-1 flex items-center justify-between">
                        <span className="font-medium text-neutral-900 dark:text-neutral-100">
                          {fb.userName}
                        </span>
                        <RatingStars rating={fb.rating} />
                      </div>
                      <p className="text-sm text-stone-600 line-clamp-2 dark:text-stone-400">
                        {fb.comment}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-6 dark:border-stone-800 dark:bg-stone-900">
                <h3 className="mb-4 font-semibold text-neutral-900 dark:text-neutral-100">
                  Recent Placements
                </h3>
                <div className="space-y-4">
                  {placements.slice(0, 3).map((placement) => (
                    <div
                      key={placement.id}
                      className="flex items-center justify-between border-b border-stone-100 pb-4 last:border-0 dark:border-stone-800"
                    >
                      <div>
                        <p className="font-medium text-neutral-900 dark:text-neutral-100">
                          {placement.userName}
                        </p>
                        <p className="text-sm text-stone-500 dark:text-stone-400">
                          {placement.role} at {placement.company}
                        </p>
                      </div>
                      <span className="font-medium text-neutral-900 dark:text-neutral-100">
                        {formatCurrency(placement.ctc)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "users" && (
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-6 dark:border-stone-800 dark:bg-stone-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                Users
              </h2>
              <button
                onClick={() => onCreateUser?.()}
                className="flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                <Plus className="h-4 w-4" />
                Add User
              </button>
            </div>
            <DataTable
              data={users}
              columns={[
                { key: "name", label: "Name" },
                { key: "email", label: "Email" },
                {
                  key: "role",
                  label: "Role",
                  render: (user: User) => (
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium capitalize text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                      {user.role.replace("_", " ")}
                    </span>
                  ),
                },
                {
                  key: "status",
                  label: "Status",
                  render: (user: User) => (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        user.status === "active"
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400"
                      }`}
                    >
                      {user.status}
                    </span>
                  ),
                },
              ]}
              actions={["Edit", "Toggle Status"]}
              onRowAction={(id, action) => {
                if (action === "Edit") onEditUser?.(id);
                if (action === "Toggle Status") {
                  const user = users.find((u) => u.id === id);
                  if (user?.status === "active") {
                    onDeactivateUser?.(id);
                  } else {
                    onActivateUser?.(id);
                  }
                }
              }}
            />
          </div>
        )}

        {activeTab === "courses" && (
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-6 dark:border-stone-800 dark:bg-stone-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                Courses
              </h2>
              <button
                onClick={() => onCreateCourse?.()}
                className="flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                <Plus className="h-4 w-4" />
                Create Course
              </button>
            </div>
            <DataTable
              data={courses}
              columns={[
                { key: "title", label: "Title" },
                { key: "duration", label: "Duration" },
                {
                  key: "type",
                  label: "Type",
                  render: (course: Course) => (
                    <span className="capitalize">{course.type}</span>
                  ),
                },
                {
                  key: "status",
                  label: "Status",
                  render: (course: Course) => (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        course.status === "active"
                          ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                          : course.status === "draft"
                          ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                          : "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400"
                      }`}
                    >
                      {course.status}
                    </span>
                  ),
                },
                { key: "activeCohorts", label: "Cohorts" },
                { key: "totalLearners", label: "Learners" },
              ]}
              actions={["Edit", "Publish", "Archive"]}
              onRowAction={(id, action) => {
                if (action === "Edit") onEditCourse?.(id);
                if (action === "Archive") onArchiveCourse?.(id);
                if (action === "Publish") onPublishCourse?.(id);
              }}
            />
          </div>
        )}

        {activeTab === "cohorts" && (
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-6 dark:border-stone-800 dark:bg-stone-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                Cohorts
              </h2>
              <button
                onClick={() => onCreateCohort?.()}
                className="flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                <Plus className="h-4 w-4" />
                Create Cohort
              </button>
            </div>
            <DataTable
              data={cohorts}
              columns={[
                { key: "name", label: "Name" },
                { key: "courseName", label: "Course" },
                { key: "mentorName", label: "Mentor" },
                {
                  key: "status",
                  label: "Status",
                  render: (cohort: Cohort) => (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        cohort.status === "active"
                          ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                          : cohort.status === "completed"
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : cohort.status === "upcoming"
                          ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                          : "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400"
                      }`}
                    >
                      {cohort.status}
                    </span>
                  ),
                },
                {
                  key: "learnerCount",
                  label: "Learners",
                  render: (cohort: Cohort) =>
                    `${cohort.learnerCount}/${cohort.maxLearners}`,
                },
                {
                  key: "averageProgress",
                  label: "Progress",
                  render: (cohort: Cohort) => `${cohort.averageProgress}%`,
                },
              ]}
              actions={["View", "Edit", "Archive"]}
              onRowAction={(id, action) => {
                if (action === "View") onViewCohort?.(id);
                if (action === "Edit") onEditCohort?.(id);
                if (action === "Archive") onArchiveCohort?.(id);
              }}
            />
          </div>
        )}

        {activeTab === "feedback" && (
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-6 dark:border-stone-800 dark:bg-stone-900">
            <h2 className="mb-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              Feedback
            </h2>
            <div className="space-y-4">
              {feedback.map((fb) => (
                <div
                  key={fb.id}
                  className="rounded-lg border border-stone-200 p-4 dark:border-stone-800"
                >
                  <div className="mb-2 flex items-start justify-between">
                    <div>
                      <p className="font-medium text-neutral-900 dark:text-neutral-100">
                        {fb.userName}
                      </p>
                      <p className="text-sm text-stone-500 dark:text-stone-400">
                        {fb.type === "course" ? fb.courseName : fb.sessionTitle}
                      </p>
                    </div>
                    <div className="text-right">
                      <RatingStars rating={fb.rating} />
                      <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                        NPS: {fb.npsScore}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-stone-600 dark:text-stone-400">
                    {fb.comment}
                  </p>
                  <p className="mt-2 text-xs text-stone-400 dark:text-stone-500">
                    {new Date(fb.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "placements" && (
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-6 dark:border-stone-800 dark:bg-stone-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                Placements
              </h2>
              <button
                onClick={() => onAddPlacement?.()}
                className="flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                <Plus className="h-4 w-4" />
                Add Placement
              </button>
            </div>
            <DataTable
              data={placements}
              columns={[
                { key: "userName", label: "Learner" },
                { key: "courseName", label: "Course" },
                { key: "company", label: "Company" },
                { key: "role", label: "Role" },
                {
                  key: "ctc",
                  label: "CTC",
                  render: (placement: Placement) =>
                    formatCurrency(placement.ctc),
                },
                {
                  key: "placementDate",
                  label: "Date",
                  render: (placement: Placement) =>
                    new Date(placement.placementDate).toLocaleDateString(
                      "en-US",
                      {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      }
                    ),
                },
              ]}
              actions={["Edit", "Delete"]}
              onRowAction={(id, action) => {
                if (action === "Edit") onEditPlacement?.(id);
                if (action === "Delete") onDeletePlacement?.(id);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
