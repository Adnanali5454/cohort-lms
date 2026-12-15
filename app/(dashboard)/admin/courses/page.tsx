"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { BookOpen, Plus, Search, Filter, MoreVertical, Edit2, Trash2 } from "lucide-react";

interface Course {
  id: string;
  title: string;
  description: string | null;
  duration: string;
  type: string;
  status: string;
  thumbnailUrl: string | null;
  moduleCount: number;
  cohortCount: number;
  totalLearners: number;
  completionRate: number;
  avgRating: number;
}

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });

  useEffect(() => {
    fetchCourses();
  }, [searchQuery, statusFilter, pagination.page]);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      });
      if (searchQuery) params.set("search", searchQuery);
      if (statusFilter) params.set("status", statusFilter);

      const res = await fetch(`/api/admin/courses?${params}`);
      const data = await res.json();
      setCourses(data.data);
      setPagination((prev) => ({ ...prev, total: data.pagination.total, totalPages: data.pagination.totalPages }));
    } catch (error) {
      console.error("Failed to fetch courses:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      case "draft": return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
      case "archived": return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">Courses</h1>
          <p className="text-stone-500 dark:text-stone-400">Manage your organization&apos;s courses</p>
        </div>
        <Link
          href="/admin/courses/new"
          className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
        >
          <Plus className="h-4 w-4" />
          Create Course
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search courses..."
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-10 pr-4 text-sm dark:border-stone-700 dark:bg-stone-800"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
        >
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-48 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800" />)}
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
          <BookOpen className="mx-auto h-12 w-12 text-stone-400" />
          <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">No courses found</h3>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <Link
              key={course.id}
              href={`/admin/courses/${course.id}`}
              className="rounded-xl border border-stone-200 bg-white p-6 transition-all hover:border-stone-300 hover:shadow-lg dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="flex items-start justify-between">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${getStatusColor(course.status)}`}>
                  {course.status}
                </span>
                <span className="text-xs text-stone-500">{course.type}</span>
              </div>
              <h3 className="mt-3 text-lg font-semibold text-stone-900 dark:text-white">{course.title}</h3>
              <p className="mt-1 text-sm text-stone-500 line-clamp-2">{course.description || "No description"}</p>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
                <div>
                  <p className="font-medium text-stone-900 dark:text-white">{course.cohortCount}</p>
                  <p className="text-xs text-stone-500">Cohorts</p>
                </div>
                <div>
                  <p className="font-medium text-stone-900 dark:text-white">{course.totalLearners}</p>
                  <p className="text-xs text-stone-500">Learners</p>
                </div>
                <div>
                  <p className="font-medium text-stone-900 dark:text-white">{course.completionRate.toFixed(0)}%</p>
                  <p className="text-xs text-stone-500">Completion</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))} disabled={pagination.page === 1} className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-stone-700">Previous</button>
          <span className="text-sm text-stone-500">Page {pagination.page} of {pagination.totalPages}</span>
          <button onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))} disabled={pagination.page === pagination.totalPages} className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-stone-700">Next</button>
        </div>
      )}
    </div>
  );
}
