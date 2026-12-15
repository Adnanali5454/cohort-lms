"use client";

import { useState, useEffect, useCallback } from "react";
import {
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  Plus,
  BookOpen,
  Users,
  Pencil,
  Trash2,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { AdminAssignmentModal } from "@/app/components/admin/AdminAssignmentModal";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { SortableModuleItem } from "@/app/components/admin/SortableModuleItem";

interface Assignment {
  id: string;
  title: string;
  description: string | null;
  dueDate: string;
  maxScore: number;
  submissionType: string;
  cohort?: { id: string; name: string } | null;
  course?: { id: string; title: string } | null;
  submissionsCount: number;
  pendingCount: number;
  gradedCount: number;
  lateCount: number;
  isPastDue: boolean;
}

interface Course {
  id: string;
  title: string;
}

interface Cohort {
  id: string;
  name: string;
  courseName?: string;
}

export default function AdminAssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [loading, setLoading] = useState(true);
  const [scopeFilter, setScopeFilter] = useState<"" | "cohort" | "course">("");
  const [cohortFilter, setCohortFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 0, total: 0 });
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] =
    useState<Assignment | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [reorderSaving, setReorderSaving] = useState(false);

  // Reorder is meaningful only when scoped to a single cohort or a single
  // course (course-wide assignments). The whole-org listing mixes scopes, so
  // drag handles stay disabled there.
  const canReorder = Boolean(cohortFilter) || Boolean(courseFilter);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);

      // Fetch courses and cohorts for filters + modal
      const [coursesRes, cohortsRes] = await Promise.all([
        fetch("/api/admin/courses?limit=200"),
        fetch("/api/admin/cohorts?limit=200"),
      ]);
      const [coursesData, cohortsData] = await Promise.all([
        coursesRes.json(),
        cohortsRes.json(),
      ]);

      setCourses(
        (coursesData.data ?? []).map(
          (c: { id: string; title: string }) => ({
            id: c.id,
            title: c.title,
          })
        )
      );
      setCohorts(
        (cohortsData.data ?? []).map(
          (c: { id: string; name: string; course?: { title: string } }) => ({
            id: c.id,
            name: c.name,
            courseName: c.course?.title,
          })
        )
      );

      // Fetch assignments with filters
      const params = new URLSearchParams();
      if (cohortFilter) params.set("cohortId", cohortFilter);
      if (courseFilter) params.set("courseId", courseFilter);
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      params.set("page", page.toString());
      params.set("limit", "10");

      const res = await fetch(`/api/admin/assignments?${params}`);
      const data = await res.json();
      setAssignments(data.data ?? []);
      setPagination({
        totalPages: data.pagination?.totalPages ?? 0,
        total: data.pagination?.total ?? 0,
      });
    } catch (error) {
      console.error("Failed to fetch assignments:", error);
    } finally {
      setLoading(false);
    }
  }, [cohortFilter, courseFilter, page, startDate, endDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreate = async (formData: {
    cohortId?: string;
    cohortIds?: string[];
    courseId?: string;
    title: string;
    description: string;
    dueDate: string;
    maxScore: number;
    submissionType: string;
    attachmentUrls: string[];
  }) => {
    const cohortIds = formData.cohortIds?.length ? formData.cohortIds : formData.cohortId ? [formData.cohortId] : [];
    const targets = cohortIds.length > 0 ? cohortIds : [undefined];
    await Promise.all(
      targets.map((cohortId) =>
        fetch("/api/admin/assignments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...formData, cohortId, cohortIds: undefined }),
        })
      )
    );
    setModalOpen(false);
    fetchData();
  };

  const handleEdit = async (formData: {
    cohortId?: string;
    cohortIds?: string[];
    courseId?: string;
    title: string;
    description: string;
    dueDate: string;
    maxScore: number;
    submissionType: string;
    attachmentUrls: string[];
  }) => {
    if (!editingAssignment) return;
    const res = await fetch(`/api/admin/assignments/${editingAssignment.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });
    if (res.ok) {
      setEditingAssignment(null);
      fetchData();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/assignments/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setDeleteConfirm(null);
      fetchData();
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !canReorder) return;

    const oldIndex = assignments.findIndex((a) => a.id === active.id);
    const newIndex = assignments.findIndex((a) => a.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(assignments, oldIndex, newIndex);
    setAssignments(reordered);

    setReorderSaving(true);
    try {
      const res = await fetch("/api/admin/assignments/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cohortId: cohortFilter || undefined,
          courseId: !cohortFilter && courseFilter ? courseFilter : undefined,
          assignmentIds: reordered.map((a) => a.id),
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save order");
      }
    } catch (err) {
      console.error("Reorder failed:", err);
      fetchData();
    } finally {
      setReorderSaving(false);
    }
  };

  // Filter displayed assignments by scope type in UI
  const displayed = assignments.filter((a) => {
    if (scopeFilter === "cohort") return !!a.cohort;
    if (scopeFilter === "course") return !!a.course && !a.cohort;
    return true;
  });

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
            Assignments
          </h1>
          <p className="text-stone-500 dark:text-stone-400">
            Create and manage assignments across courses and cohorts
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
        >
          <Plus className="h-4 w-4" />
          Create Assignment
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Scope type filter */}
        <div className="flex rounded-lg border border-stone-200 bg-white p-1 dark:border-stone-700 dark:bg-stone-900">
          {(
            [
              { value: "", label: "All" },
              { value: "cohort", label: "By Cohort" },
              { value: "course", label: "By Course" },
            ] as { value: "" | "cohort" | "course"; label: string }[]
          ).map((opt) => (
            <button
              key={opt.value}
              onClick={() => {
                setScopeFilter(opt.value);
                setCohortFilter("");
                setCourseFilter("");
                setPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                scopeFilter === opt.value
                  ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900"
                  : "text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Cohort filter */}
        {scopeFilter !== "course" && (
          <select
            value={cohortFilter}
            onChange={(e) => {
              setCohortFilter(e.target.value);
              setCourseFilter("");
              setPage(1);
            }}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900"
          >
            <option value="">All Cohorts</option>
            {cohorts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}

        {/* Course filter */}
        {scopeFilter !== "cohort" && (
          <select
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setCohortFilter("");
              setPage(1);
            }}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900"
          >
            <option value="">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        )}

        {/* Date filter */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-stone-500">From</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 text-stone-700 dark:text-stone-300"
          />
          <span className="text-sm text-stone-500">To</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 text-stone-700 dark:text-stone-300"
          />
          {(startDate || endDate) && (
            <button
              onClick={() => {
                setStartDate("");
                setEndDate("");
                setPage(1);
              }}
              className="text-sm text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 ml-1 font-medium"
            >
              Clear Dates
            </button>
          )}
        </div>
      </div>

      {/* Assignment List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800"
            />
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
          <FileText className="mx-auto h-12 w-12 text-stone-400" />
          <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">
            No assignments found
          </h3>
          <p className="mt-2 text-stone-500 dark:text-stone-400">
            Create your first assignment to get started.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {canReorder && (
            <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
              {reorderSaving ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Saving order...
                </>
              ) : (
                <span>Drag the handle on the left of each assignment to reorder.</span>
              )}
            </div>
          )}
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={(canReorder ? assignments : displayed).map((a) => a.id)}
              strategy={verticalListSortingStrategy}
            >
              {(canReorder ? assignments : displayed).map((assignment) => (
                <SortableModuleItem key={assignment.id} id={assignment.id}>
                  {(dragHandle) => (
                    <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          {canReorder && <div className="pt-1">{dragHandle}</div>}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
                                {assignment.title}
                              </h3>
                              {assignment.isPastDue && (
                                <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-400">
                                  Past Due
                                </span>
                              )}
                            </div>

                            {/* Scope badge */}
                            <div className="mt-1 flex items-center gap-1.5 text-sm text-stone-500 dark:text-stone-400">
                              {assignment.cohort ? (
                                <>
                                  <Users className="h-3.5 w-3.5" />
                                  <span>{assignment.cohort.name}</span>
                                </>
                              ) : assignment.course ? (
                                <>
                                  <BookOpen className="h-3.5 w-3.5" />
                                  <span>{assignment.course.title}</span>
                                  <span className="rounded bg-blue-100 px-1.5 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                                    Course-wide
                                  </span>
                                </>
                              ) : null}
                            </div>

                            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-stone-500">
                              <span className="flex items-center gap-1">
                                <Clock className="h-4 w-4" />
                                Due: {new Date(assignment.dueDate).toLocaleDateString()}
                              </span>
                              <span>Max Score: {assignment.maxScore}</span>
                              <span className="capitalize">{assignment.submissionType}</span>
                            </div>
                          </div>
                        </div>

                        {/* Stats + Actions */}
                        <div className="flex shrink-0 items-center gap-3">
                          {assignment.pendingCount > 0 && (
                            <div className="flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1.5 dark:bg-amber-900/30">
                              <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                              <span className="text-sm font-medium text-amber-700 dark:text-amber-400">
                                {assignment.pendingCount} pending
                              </span>
                            </div>
                          )}
                          <div className="flex items-center gap-1.5 rounded-lg bg-green-100 px-2.5 py-1.5 dark:bg-green-900/30">
                            <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                            <span className="text-sm font-medium text-green-700 dark:text-green-400">
                              {assignment.gradedCount} graded
                            </span>
                          </div>

                          <Link
                            href={`/admin/assignments/${assignment.id}`}
                            className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                          >
                            View Submissions
                          </Link>
                          <button
                            onClick={() => setEditingAssignment(assignment)}
                            className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-300"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(assignment.id)}
                            className="rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </SortableModuleItem>
              ))}
            </SortableContext>
          </DndContext>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            disabled={page === 1}
            className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300"
          >
            Previous
          </button>
          <span className="text-sm text-stone-500">
            Page {page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => setPage((prev) => Math.min(pagination.totalPages, prev + 1))}
            disabled={page === pagination.totalPages}
            className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300"
          >
            Next
          </button>
        </div>
      )}

      {/* Create Modal */}
      <AdminAssignmentModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreate}
        courses={courses}
        cohorts={cohorts}
      />

      {/* Edit Modal */}
      <AdminAssignmentModal
        isOpen={!!editingAssignment}
        onClose={() => setEditingAssignment(null)}
        onSubmit={handleEdit}
        assignment={editingAssignment}
        courses={courses}
        cohorts={cohorts}
      />

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setDeleteConfirm(null)}
          />
          <div className="relative rounded-lg bg-white p-6 shadow-xl dark:bg-neutral-900">
            <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
              Delete Assignment?
            </h3>
            <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
              This will permanently delete the assignment and all submissions.
              This cannot be undone.
            </p>
            <div className="mt-4 flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
