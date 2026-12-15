"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  Plus,
  Search,
  Filter,
  MoreVertical,
  Edit2,
  UserX,
  Shield,
  BookOpen,
  GraduationCap,
  TrendingUp,
  Eye,
} from "lucide-react";

// ── Basic user row (non-learner roles) ──────────────────────────────────────
interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  avatarUrl: string | null;
  createdAt: string;
  lastLogin: string | null;
  enrollmentCount: number;
  cohortCount: number;
}

// ── Enriched learner row (from /api/admin/learners) ─────────────────────────
interface Enrollment {
  cohortId: string;
  cohortName: string;
  courseId: string;
  courseName: string;
  progress: number;
  score: number;
  status: string;
  enrolledAt: string;
}

interface LearnerRow {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
  lastLogin: string | null;
  enrollmentCount: number;
  avgProgress: number;
  avgScore: number;
  atRiskCount: number;
  enrollments: Enrollment[];
  enrollment?: Enrollment;
}

interface Course {
  id: string;
  title: string;
}

interface Cohort {
  id: string;
  name: string;
  course: { id: string; title: string };
}

export default function AdminUsersPage() {
  // ── shared state ──────────────────────────────────────────────────────────
  const [users, setUsers] = useState<User[]>([]);
  const [learners, setLearners] = useState<LearnerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  // ── learner-specific filters ──────────────────────────────────────────────
  const [courses, setCourses] = useState<Course[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [courseFilter, setCourseFilter] = useState("");
  const [cohortFilter, setCohortFilter] = useState("");
  const [enrollmentStatusFilter, setEnrollmentStatusFilter] = useState("");

  const isLearnerMode = roleFilter === "learner";

  // ── fetch courses + cohorts once (for learner filter dropdowns) ───────────
  useEffect(() => {
    const load = async () => {
      const [cr, chr] = await Promise.all([
        fetch("/api/admin/courses?limit=200"),
        fetch("/api/admin/cohorts?limit=200"),
      ]);
      const [cd, chd] = await Promise.all([cr.json(), chr.json()]);
      setCourses(cd.data ?? []);
      setCohorts(chd.data ?? []);
    };
    load().catch(console.error);
  }, []);

  // ── clear learner filters when role changes away from learner ─────────────
  useEffect(() => {
    if (!isLearnerMode) {
      setCourseFilter("");
      setCohortFilter("");
      setEnrollmentStatusFilter("");
    }
  }, [isLearnerMode]);

  // ── main data fetch ───────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      });
      if (searchQuery) params.set("search", searchQuery);

      if (isLearnerMode) {
        // Use learners API which supports course/cohort/enrollment-status filters
        if (courseFilter) params.set("courseId", courseFilter);
        if (cohortFilter) params.set("cohortId", cohortFilter);
        if (enrollmentStatusFilter) params.set("status", enrollmentStatusFilter);

        const res = await fetch(`/api/admin/learners?${params}`);
        const data = await res.json();
        setLearners(data.data ?? []);
        setPagination((p) => ({
          ...p,
          total: data.pagination?.total ?? 0,
          totalPages: data.pagination?.totalPages ?? 0,
        }));
      } else {
        // Use users API
        if (roleFilter) params.set("role", roleFilter);
        if (statusFilter) params.set("status", statusFilter);

        const res = await fetch(`/api/admin/users?${params}`);
        const data = await res.json();
        setUsers(data.data ?? []);
        setPagination((p) => ({
          ...p,
          total: data.pagination?.total ?? 0,
          totalPages: data.pagination?.totalPages ?? 0,
        }));
      }
    } catch (err) {
      console.error("Failed to fetch users:", err);
    } finally {
      setLoading(false);
    }
  }, [
    searchQuery,
    roleFilter,
    statusFilter,
    courseFilter,
    cohortFilter,
    enrollmentStatusFilter,
    pagination.page,
    isLearnerMode,
  ]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const resetPage = () => setPagination((p) => ({ ...p, page: 1 }));

  const handleDeactivate = async (userId: string) => {
    if (!confirm("Are you sure you want to deactivate this user?")) return;
    try {
      await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
      fetchData();
    } catch (err) {
      console.error("Failed to deactivate user:", err);
    }
    setActiveMenu(null);
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400";
      case "mentor":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      case "learner":
        return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };

  const getEnrollmentStatusBadge = (learner: LearnerRow) => {
    if (learner.atRiskCount > 0) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-1 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-400">
          At Risk
        </span>
      );
    }
    if (learner.enrollmentCount > 0) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
          On Track
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-1 text-xs font-medium text-stone-500 dark:bg-stone-800 dark:text-stone-400">
        Not Enrolled
      </span>
    );
  };

  const hasActiveFilters =
    searchQuery || roleFilter || statusFilter || courseFilter || cohortFilter || enrollmentStatusFilter;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
            Users
          </h1>
          <p className="text-stone-500 dark:text-stone-400">
            Manage all users in your organization
          </p>
        </div>
        <Link
          href="/admin/users/new"
          className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
        >
          <Plus className="h-4 w-4" />
          Add User
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); resetPage(); }}
            placeholder="Search by name, email, or phone..."
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-stone-500" />

          {/* Role filter — always visible */}
          <select
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value); resetPage(); }}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
          >
            <option value="">All Roles</option>
            <option value="learner">Learner</option>
            <option value="mentor">Mentor</option>
            <option value="admin">Admin</option>
          </select>

          {/* Status filter — only for non-learner roles */}
          {!isLearnerMode && (
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); resetPage(); }}
              className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          )}

          {/* Learner-specific filters */}
          {isLearnerMode && (
            <>
              <select
                value={courseFilter}
                onChange={(e) => {
                  setCourseFilter(e.target.value);
                  setCohortFilter(""); // reset cohort when course changes
                  resetPage();
                }}
                className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
              >
                <option value="">All Courses</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>

              <select
                value={cohortFilter}
                onChange={(e) => { setCohortFilter(e.target.value); resetPage(); }}
                className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
              >
                <option value="">All Cohorts</option>
                {cohorts
                  .filter((ch) => !courseFilter || ch.course?.id === courseFilter)
                  .map((ch) => (
                    <option key={ch.id} value={ch.id}>{ch.name}</option>
                  ))}
              </select>

              <select
                value={enrollmentStatusFilter}
                onChange={(e) => { setEnrollmentStatusFilter(e.target.value); resetPage(); }}
                className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
              >
                <option value="">All Statuses</option>
                <option value="on_track">On Track</option>
                <option value="ahead">Ahead</option>
                <option value="at_risk">At Risk</option>
              </select>
            </>
          )}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800" />
          ))}
        </div>
      ) : (isLearnerMode ? learners : users).length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
          <Users className="mx-auto h-12 w-12 text-stone-400" />
          <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">
            No users found
          </h3>
          <p className="mt-2 text-stone-500 dark:text-stone-400">
            {hasActiveFilters ? "Try adjusting your filters" : "Add your first user to get started."}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-200 dark:border-stone-800">
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">User</th>

                  {isLearnerMode ? (
                    <>
                      <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                        <span className="flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5" /> Course
                        </span>
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                        <span className="flex items-center gap-1">
                          <GraduationCap className="h-3.5 w-3.5" /> Cohort
                        </span>
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                        <span className="flex items-center gap-1">
                          <TrendingUp className="h-3.5 w-3.5" /> Progress
                        </span>
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">Status</th>
                    </>
                  ) : (
                    <>
                      <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">Role</th>
                      <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">Status</th>
                      <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">Activity</th>
                    </>
                  )}

                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLearnerMode
                  ? learners.map((learner) => {
                      // Use the first enrollment when no cohort filter, or the matched one
                      const primaryEnrollment =
                        learner.enrollment ?? learner.enrollments?.[0] ?? null;
                      return (
                        <tr
                          key={learner.id}
                          className="border-b border-stone-100 last:border-0 dark:border-stone-800"
                        >
                          {/* User cell */}
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-200 dark:bg-stone-700">
                                {learner.avatarUrl ? (
                                  <img
                                    src={learner.avatarUrl}
                                    alt={learner.name}
                                    className="h-10 w-10 rounded-full object-cover"
                                  />
                                ) : (
                                  <span className="text-sm font-medium text-stone-600 dark:text-stone-300">
                                    {learner.name.charAt(0)}
                                  </span>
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

                          {/* Course */}
                          <td className="px-6 py-4 text-sm text-stone-700 dark:text-stone-300">
                            {primaryEnrollment ? (
                              <span>{primaryEnrollment.courseName}</span>
                            ) : (
                              <span className="text-stone-400">—</span>
                            )}
                            {learner.enrollmentCount > 1 && (
                              <span className="ml-1 text-xs text-stone-400">
                                +{learner.enrollmentCount - 1} more
                              </span>
                            )}
                          </td>

                          {/* Cohort */}
                          <td className="px-6 py-4 text-sm text-stone-700 dark:text-stone-300">
                            {primaryEnrollment ? (
                              <span>{primaryEnrollment.cohortName}</span>
                            ) : (
                              <span className="text-stone-400">—</span>
                            )}
                          </td>

                          {/* Progress */}
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                                <div
                                  className="h-full rounded-full bg-blue-500"
                                  style={{ width: `${Math.min(learner.avgProgress, 100)}%` }}
                                />
                              </div>
                              <span className="text-xs text-stone-500">
                                {Math.round(learner.avgProgress)}%
                              </span>
                            </div>
                          </td>

                          {/* Enrollment Status */}
                          <td className="px-6 py-4">{getEnrollmentStatusBadge(learner)}</td>

                          {/* Actions */}
                          <td className="px-6 py-4">
                            <Link
                              href={`/admin/learners/${learner.id}`}
                              className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
                            >
                              <Eye className="h-4 w-4" />
                              View
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  : users.map((user) => (
                      <tr
                        key={user.id}
                        className="border-b border-stone-100 last:border-0 dark:border-stone-800"
                      >
                        {/* User cell */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-stone-200 dark:bg-stone-700">
                              {user.avatarUrl ? (
                                <img
                                  src={user.avatarUrl}
                                  alt={user.name}
                                  className="h-10 w-10 rounded-full object-cover"
                                />
                              ) : (
                                <div className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-medium text-stone-600 dark:text-stone-300">
                                  {user.name.charAt(0)}
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="font-medium text-stone-900 dark:text-white">
                                {user.name}
                              </p>
                              <p className="text-sm text-stone-500">{user.email}</p>
                            </div>
                          </div>
                        </td>

                        {/* Role */}
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex rounded-full px-2 py-1 text-xs font-medium capitalize ${getRoleBadgeColor(user.role)}`}
                          >
                            {user.role}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                              user.status === "active"
                                ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                            }`}
                          >
                            {user.status}
                          </span>
                        </td>

                        {/* Activity */}
                        <td className="px-6 py-4 text-sm text-stone-500">
                          {user.lastLogin
                            ? `Last login: ${new Date(user.lastLogin).toLocaleDateString()}`
                            : "Never logged in"}
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4">
                          <div className="relative">
                            <button
                              onClick={() =>
                                setActiveMenu(activeMenu === user.id ? null : user.id)
                              }
                              className="rounded p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                            >
                              <MoreVertical className="h-5 w-5 text-stone-500" />
                            </button>
                            {activeMenu === user.id && (
                              <div className="absolute right-0 z-10 mt-1 w-48 rounded-lg border border-stone-200 bg-white py-1 shadow-lg dark:border-stone-700 dark:bg-stone-800">
                                <Link
                                  href={`/admin/users/${user.id}`}
                                  className="flex items-center gap-2 px-4 py-2 text-sm text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-700"
                                  onClick={() => setActiveMenu(null)}
                                >
                                  <Edit2 className="h-4 w-4" />
                                  Edit User
                                </Link>
                                <Link
                                  href={`/admin/users/${user.id}?tab=role`}
                                  className="flex items-center gap-2 px-4 py-2 text-sm text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-700"
                                  onClick={() => setActiveMenu(null)}
                                >
                                  <Shield className="h-4 w-4" />
                                  Change Role
                                </Link>
                                <button
                                  onClick={() => handleDeactivate(user.id)}
                                  className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                                >
                                  <UserX className="h-4 w-4" />
                                  Deactivate
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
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
    </div>
  );
}
