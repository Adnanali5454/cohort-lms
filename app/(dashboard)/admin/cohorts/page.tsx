"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Plus,
  Search,
  Users,
  Calendar,
} from "lucide-react";

interface Cohort {
  id: string;
  name: string;
  course: { id: string; title: string };
  mentor: { id: string; name: string } | null;
  startDate: string;
  endDate: string;
  status: string;
  learnerCount: number;
  maxLearners: number;
}

export default function AdminCohortsPage() {
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  useEffect(() => {
    fetchCohorts();
  }, [searchQuery, statusFilter, pagination.page]);

  const fetchCohorts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      });
      if (searchQuery) params.set("search", searchQuery);
      if (statusFilter) params.set("status", statusFilter);

      const res = await fetch(`/api/admin/cohorts?${params}`);
      const data = await res.json();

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
        return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      case "upcoming":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      case "completed":
        return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
            Cohorts
          </h1>
          <p className="text-stone-500 dark:text-stone-400">
            Manage course cohorts and learner groups
          </p>
        </div>
        <Link
          href="/admin/cohorts/new"
          className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
        >
          <Plus className="h-4 w-4" />
          Create Cohort
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPagination((prev) => ({ ...prev, page: 1 }));
            }}
            placeholder="Search cohorts..."
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPagination((prev) => ({ ...prev, page: 1 }));
          }}
          className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
        >
          <option value="">All Statuses</option>
          <option value="upcoming">Upcoming</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {/* Cohorts Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-48 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800"
            />
          ))}
        </div>
      ) : cohorts.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
          <GraduationCap className="mx-auto h-12 w-12 text-stone-400" />
          <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">
            No cohorts found
          </h3>
          <p className="mt-2 text-stone-500">
            {searchQuery || statusFilter
              ? "Try adjusting your filters"
              : "Create your first cohort to get started"}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {cohorts.map((cohort) => (
            <Link
              key={cohort.id}
              href={`/admin/cohorts/${cohort.id}`}
              className="rounded-xl border border-stone-200 bg-white p-6 transition-all hover:border-stone-300 hover:shadow-lg dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-700"
            >
              <div className="flex items-start justify-between">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${getStatusColor(cohort.status)}`}
                >
                  {cohort.status}
                </span>
              </div>

              <h3 className="mt-3 text-lg font-semibold text-stone-900 dark:text-white">
                {cohort.name}
              </h3>
              <p className="mt-1 text-sm text-stone-500">{cohort.course.title}</p>

              <div className="mt-4 space-y-2">
                <div className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400">
                  <Calendar className="h-4 w-4" />
                  <span>
                    {new Date(cohort.startDate).toLocaleDateString()} -{" "}
                    {new Date(cohort.endDate).toLocaleDateString()}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400">
                  <Users className="h-4 w-4" />
                  <span>
                    {cohort.learnerCount} / {cohort.maxLearners} learners
                  </span>
                </div>

                {cohort.mentor && (
                  <p className="text-sm text-stone-500">
                    Mentor: {cohort.mentor.name}
                  </p>
                )}
              </div>

              {/* Progress bar */}
              <div className="mt-4">
                <div className="h-2 w-full rounded-full bg-stone-100 dark:bg-stone-800">
                  <div
                    className="h-2 rounded-full bg-stone-900 dark:bg-white"
                    style={{
                      width: `${Math.min((cohort.learnerCount / cohort.maxLearners) * 100, 100)}%`,
                    }}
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
