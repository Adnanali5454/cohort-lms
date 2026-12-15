"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  Calendar,
  BookOpen,
  TrendingUp,
  ChevronRight,
  Filter,
} from "lucide-react";

interface Cohort {
  id: string;
  name: string;
  course: {
    id: string;
    title: string;
    thumbnailUrl: string | null;
  };
  status: "upcoming" | "active" | "completed" | "archived";
  startDate: string;
  endDate: string;
  learnerCount: number;
  assignmentCount: number;
  sessionCount: number;
  avgProgress: number;
  avgScore: number;
  attendanceRate: number;
}

interface PaginatedResponse {
  data: Cohort[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}

export default function MentorCohortsPage() {
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  useEffect(() => {
    fetchCohorts();
  }, [statusFilter, pagination.page]);

  const fetchCohorts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      });
      if (statusFilter) params.set("status", statusFilter);

      const res = await fetch(`/api/mentor/cohorts?${params}`);
      const data: PaginatedResponse = await res.json();

      setCohorts(data.data);
      setPagination((prev) => ({
        ...prev,
        total: data.pagination.total,
        totalPages: data.pagination.totalPages,
      }));
    } catch (error) {
      console.error("Failed to fetch cohorts:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      case "upcoming":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
      case "completed":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
      case "archived":
        return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
            My Cohorts
          </h1>
          <p className="text-stone-500 dark:text-stone-400">
            Manage your assigned cohorts and track learner progress
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-stone-500" />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPagination((prev) => ({ ...prev, page: 1 }));
            }}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="upcoming">Upcoming</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {/* Cohorts Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800"
            />
          ))}
        </div>
      ) : cohorts.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
          <Users className="mx-auto h-12 w-12 text-stone-400" />
          <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">
            No cohorts found
          </h3>
          <p className="mt-2 text-stone-500 dark:text-stone-400">
            You are not assigned to any cohorts yet.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {cohorts.map((cohort) => (
            <Link
              key={cohort.id}
              href={`/mentor/cohorts/${cohort.id}`}
              className="group rounded-xl border border-stone-200 bg-white p-6 transition-all hover:border-stone-300 hover:shadow-lg dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-700"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusColor(cohort.status)}`}
                  >
                    {cohort.status.charAt(0).toUpperCase() + cohort.status.slice(1)}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold text-stone-900 dark:text-white">
                    {cohort.name}
                  </h3>
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    {cohort.course.title}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-stone-400 transition-transform group-hover:translate-x-1" />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-stone-400" />
                  <span className="text-sm text-stone-600 dark:text-stone-300">
                    {cohort.learnerCount} learners
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-stone-400" />
                  <span className="text-sm text-stone-600 dark:text-stone-300">
                    {cohort.assignmentCount} assignments
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-stone-400" />
                  <span className="text-sm text-stone-600 dark:text-stone-300">
                    {new Date(cohort.startDate).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-stone-400" />
                  <span className="text-sm text-stone-600 dark:text-stone-300">
                    {cohort.avgProgress.toFixed(0)}% progress
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-stone-500 dark:text-stone-400">
                    Attendance Rate
                  </span>
                  <span className="font-medium text-stone-900 dark:text-white">
                    {cohort.attendanceRate.toFixed(0)}%
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                  <div
                    className="h-full rounded-full bg-green-500"
                    style={{ width: `${cohort.attendanceRate}%` }}
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() =>
              setPagination((prev) => ({ ...prev, page: prev.page - 1 }))
            }
            disabled={pagination.page === 1}
            className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-stone-700"
          >
            Previous
          </button>
          <span className="text-sm text-stone-500">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() =>
              setPagination((prev) => ({ ...prev, page: prev.page + 1 }))
            }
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
