"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  Plus,
  Filter,
  Loader2,
} from "lucide-react";
import { AssignmentModal } from "@/app/components/modals";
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
  cohort: {
    id: string;
    name: string;
  } | null;
  submissionsCount: number;
  pendingCount: number;
  gradedCount: number;
  lateCount: number;
  isPastDue: boolean;
}

interface Cohort {
  id: string;
  name: string;
  courseName: string;
}

export default function MentorAssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [cohortFilter, setCohortFilter] = useState<string>("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 0, total: 0 });
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [reorderSaving, setReorderSaving] = useState(false);

  // Reorder only makes sense when scoped to a single cohort.
  const canReorder = Boolean(cohortFilter);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    fetchData();
  }, [statusFilter, cohortFilter, page, startDate, endDate]);

  const fetchData = async () => {
    try {
      setLoading(true);

      // Fetch cohorts for filter and modal
      const cohortsRes = await fetch("/api/mentor/cohorts?limit=100");
      const cohortsData = await cohortsRes.json();
      setCohorts(
        cohortsData.data.map((c: { id: string; name: string; course: { title: string } }) => ({
          id: c.id,
          name: c.name,
          courseName: c.course.title,
        }))
      );

      // Fetch assignments
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      if (cohortFilter) params.set("cohortId", cohortFilter);
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      params.set("page", page.toString());
      params.set("limit", "10");

      const res = await fetch(`/api/mentor/assignments?${params}`);
      const data = await res.json();
      setAssignments(data.data ?? []);
      setPagination({
        totalPages: data.pagination?.totalPages ?? 0,
        total: data.pagination?.total ?? 0,
      });
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAssignment = async (assignmentData: {
    cohortId: string;
    title: string;
    description?: string;
    dueDate: string;
    maxScore?: number;
    submissionType?: string;
    attachmentUrls?: string[];
  }) => {
    try {
      const res = await fetch("/api/mentor/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(assignmentData),
      });

      if (res.ok) {
        setModalOpen(false);
        fetchData();
      }
    } catch (error) {
      console.error("Failed to create assignment:", error);
    }
  };

  const isPastDue = (dueDate: string) => new Date(dueDate) < new Date();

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
      const res = await fetch("/api/mentor/assignments/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cohortId: cohortFilter,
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
            Assignments
          </h1>
          <p className="text-stone-500 dark:text-stone-400">
            Manage assignments and grade submissions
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
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-stone-500" />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
          >
            <option value="">All Assignments</option>
            <option value="pending">Has Pending Submissions</option>
            <option value="graded">All Graded</option>
            <option value="overdue">Overdue</option>
          </select>
        </div>
        <select
          value={cohortFilter}
          onChange={(e) => {
            setCohortFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
        >
          <option value="">All Cohorts</option>
          {cohorts.map((cohort) => (
            <option key={cohort.id} value={cohort.id}>
              {cohort.name}
            </option>
          ))}
        </select>

        {/* Date Filter */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-stone-500">From</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 text-stone-700 dark:text-stone-300"
          />
          <span className="text-sm text-stone-500">To</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800 text-stone-700 dark:text-stone-300"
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

      {/* Assignments List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800"
            />
          ))}
        </div>
      ) : assignments.length === 0 ? (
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
              items={assignments.map((a) => a.id)}
              strategy={verticalListSortingStrategy}
            >
              {assignments.map((assignment) => {
                if (!canReorder) {
                  return (
                    <Link
                      key={assignment.id}
                      href={`/mentor/assignments/${assignment.id}`}
                      className="block rounded-xl border border-stone-200 bg-white p-6 transition-all hover:border-stone-300 hover:shadow-md dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-700"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-semibold text-stone-900 dark:text-white">
                              {assignment.title}
                            </h3>
                            {isPastDue(assignment.dueDate) && assignment.pendingCount > 0 && (
                              <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-400">
                                Past Due
                              </span>
                            )}
                          </div>
                          {assignment.cohort && (
                            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                              {assignment.cohort.name}
                            </p>
                          )}
                          <div className="mt-2 flex items-center gap-4 text-sm text-stone-500">
                            <span className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              Due: {new Date(assignment.dueDate).toLocaleDateString()}
                            </span>
                            <span>Max Score: {assignment.maxScore}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          {assignment.pendingCount > 0 && (
                            <div className="flex items-center gap-2 rounded-lg bg-amber-100 px-3 py-2 dark:bg-amber-900/30">
                              <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                              <span className="text-sm font-medium text-amber-700 dark:text-amber-400">
                                {assignment.pendingCount} pending
                              </span>
                            </div>
                          )}
                          {assignment.lateCount > 0 && (
                            <div className="flex items-center gap-2 rounded-lg bg-red-100 px-3 py-2 dark:bg-red-900/30">
                              <Clock className="h-4 w-4 text-red-600 dark:text-red-400" />
                              <span className="text-sm font-medium text-red-700 dark:text-red-400">
                                {assignment.lateCount} late
                              </span>
                            </div>
                          )}
                          <div className="flex items-center gap-2 rounded-lg bg-green-100 px-3 py-2 dark:bg-green-900/30">
                            <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                            <span className="text-sm font-medium text-green-700 dark:text-green-400">
                              {assignment.gradedCount} graded
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                }

                return (
                  <SortableModuleItem key={assignment.id} id={assignment.id}>
                    {(dragHandle) => (
                      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                        <div className="flex items-start justify-between">
                          <div className="flex flex-1 items-start gap-3">
                            <div className="pt-1">{dragHandle}</div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <Link
                                  href={`/mentor/assignments/${assignment.id}`}
                                  className="text-lg font-semibold text-stone-900 hover:underline dark:text-white"
                                >
                                  {assignment.title}
                                </Link>
                                {isPastDue(assignment.dueDate) && assignment.pendingCount > 0 && (
                                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-400">
                                    Past Due
                                  </span>
                                )}
                              </div>
                              {assignment.cohort && (
                                <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                                  {assignment.cohort.name}
                                </p>
                              )}
                              <div className="mt-2 flex items-center gap-4 text-sm text-stone-500">
                                <span className="flex items-center gap-1">
                                  <Clock className="h-4 w-4" />
                                  Due: {new Date(assignment.dueDate).toLocaleDateString()}
                                </span>
                                <span>Max Score: {assignment.maxScore}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            {assignment.pendingCount > 0 && (
                              <div className="flex items-center gap-2 rounded-lg bg-amber-100 px-3 py-2 dark:bg-amber-900/30">
                                <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                                <span className="text-sm font-medium text-amber-700 dark:text-amber-400">
                                  {assignment.pendingCount} pending
                                </span>
                              </div>
                            )}
                            {assignment.lateCount > 0 && (
                              <div className="flex items-center gap-2 rounded-lg bg-red-100 px-3 py-2 dark:bg-red-900/30">
                                <Clock className="h-4 w-4 text-red-600 dark:text-red-400" />
                                <span className="text-sm font-medium text-red-700 dark:text-red-400">
                                  {assignment.lateCount} late
                                </span>
                              </div>
                            )}
                            <div className="flex items-center gap-2 rounded-lg bg-green-100 px-3 py-2 dark:bg-green-900/30">
                              <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                              <span className="text-sm font-medium text-green-700 dark:text-green-400">
                                {assignment.gradedCount} graded
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </SortableModuleItem>
                );
              })}
            </SortableContext>
          </DndContext>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            disabled={page === 1}
            className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300"
          >
            Previous
          </button>
          <span className="text-sm text-stone-500">
            Page {page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => setPage((prev) => Math.min(pagination.totalPages, prev + 1))}
            disabled={page === pagination.totalPages}
            className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300"
          >
            Next
          </button>
        </div>
      )}

      {/* Create Assignment Modal */}
      <AssignmentModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateAssignment}
        cohorts={cohorts}
      />
    </div>
  );
}
