"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ClipboardList,
  Clock,
  ChevronRight,
  FileText,
  Link as LinkIcon,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Flame,
} from "lucide-react";
import { AnimatedGridItem } from "@/app/components/ui/animated-card";
import { BackgroundGradient } from "@/app/components/ui/background-gradient";
import { cn } from "@/app/lib/utils";

interface Assignment {
  id: string;
  title: string;
  description: string | null;
  dueDate: string;
  maxScore: number;
  submissionType: string;
  status: string;
  cohort: {
    id: string;
    name: string;
  } | null;
  course: {
    id: string;
    title: string;
  } | null;
  submission: {
    id: string;
    submittedAt: string;
    status: string;
    score: number | null;
    feedback: string | null;
    fileUrl: string | null;
  } | null;
}

interface AssignmentsData {
  assignments: Assignment[];
  summary: {
    total: number;
    pending: number;
    submitted: number;
    graded: number;
    overdue: number;
  };
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}

export default function LearnerAssignmentsPage() {
  const router = useRouter();
  const [data, setData] = useState<AssignmentsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    async function fetchAssignments() {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (filter !== "all") params.set("status", filter);
        if (startDate) params.set("startDate", startDate);
        if (endDate) params.set("endDate", endDate);
        params.set("page", page.toString());
        params.set("limit", "10");

        const res = await fetch(`/api/learner/assignments?${params}`);
        if (res.ok) {
          const assignmentsData = await res.json();
          setData(assignmentsData);
        }
      } catch (error) {
        console.error("Failed to fetch assignments:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchAssignments();
  }, [filter, page, startDate, endDate]);

  const filteredAssignments = data?.assignments ?? [];

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: "bg-gradient-to-r from-yellow-400/70 to-orange-400/70 text-white",
      submitted: "bg-gradient-to-r from-blue-400/70 to-blue-500/70 text-white",
      graded: "bg-gradient-to-r from-green-400/70 to-emerald-500/70 text-white",
      overdue: "bg-gradient-to-r from-red-400/70 to-red-500/70 text-white",
    };
    return (
      <motion.span
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className={cn("rounded-full px-3 py-1 text-xs font-medium shadow-sm", styles[status] || styles.pending)}
      >
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </motion.span>
    );
  };

  const getSubmissionIcon = (type: string) => {
    switch (type) {
      case "file":
        return <FileText className="h-4 w-4" />;
      case "link":
        return <LinkIcon className="h-4 w-4" />;
      default:
        return <ClipboardList className="h-4 w-4" />;
    }
  };

  const getDaysUntil = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diff = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (diff < 0) return { text: `${Math.abs(diff)} days overdue`, isOverdue: true };
    if (diff === 0) return { text: "Due today", isOverdue: false };
    if (diff === 1) return { text: "Due tomorrow", isOverdue: false };
    return { text: `${diff} days left`, isOverdue: false };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="h-8 w-8 rounded-full border-4 border-stone-200 border-t-orange-500"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Animated Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">
            Assignments
          </h1>
          <motion.div
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 1 }}
          >
            <ClipboardList className="h-7 w-7 text-orange-500" />
          </motion.div>
        </div>
        <p className="mt-2 text-stone-500 dark:text-stone-400">
          View and submit your assignments
        </p>
      </motion.div>

      {/* Summary Stats with Acernity UI */}
      {data && (
        <div className="grid gap-4 sm:grid-cols-5">
          <AnimatedGridItem index={0}>
            <motion.div
              whileHover={{ scale: 1.05, y: -5 }}
              className="group relative overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-br from-white to-stone-50 p-5 dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-purple-400/70 to-purple-500/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Total</p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="mt-1 text-3xl font-bold text-neutral-900 dark:text-neutral-100"
                >
                  {data.summary.total}
                </motion.p>
              </div>
            </motion.div>
          </AnimatedGridItem>

          <AnimatedGridItem index={1}>
            <motion.div
              whileHover={{ scale: 1.05, y: -5 }}
              className="group relative overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-br from-white to-stone-50 p-5 dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-yellow-400/70 to-orange-400/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Pending</p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="mt-1 text-3xl font-bold text-yellow-600 dark:text-yellow-400"
                >
                  {data.summary.pending}
                </motion.p>
              </div>
            </motion.div>
          </AnimatedGridItem>

          <AnimatedGridItem index={2}>
            <motion.div
              whileHover={{ scale: 1.05, y: -5 }}
              className="group relative overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-br from-white to-stone-50 p-5 dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-blue-400/70 to-blue-500/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Submitted</p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="mt-1 text-3xl font-bold text-blue-600 dark:text-blue-400"
                >
                  {data.summary.submitted}
                </motion.p>
              </div>
            </motion.div>
          </AnimatedGridItem>

          <AnimatedGridItem index={3}>
            <motion.div
              whileHover={{ scale: 1.05, y: -5 }}
              className="group relative overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-br from-white to-stone-50 p-5 dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-green-400/70 to-emerald-500/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Graded</p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="mt-1 text-3xl font-bold text-green-600 dark:text-green-400"
                >
                  {data.summary.graded}
                </motion.p>
              </div>
            </motion.div>
          </AnimatedGridItem>

          <AnimatedGridItem index={4}>
            <motion.div
              whileHover={{ scale: 1.05, y: -5 }}
              className="group relative overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-br from-white to-stone-50 p-5 dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-red-400/70 to-red-500/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Overdue</p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                  className="mt-1 text-3xl font-bold text-red-600 dark:text-red-400"
                >
                  {data.summary.overdue}
                </motion.p>
              </div>
            </motion.div>
          </AnimatedGridItem>
        </div>
      )}

      {/* Animated Filter Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="flex gap-2 overflow-x-auto"
      >
        {["all", "pending", "submitted", "graded", "overdue"].map((f, index) => (
          <motion.button
            key={f}
            onClick={() => {
              setFilter(f);
              setPage(1);
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.8 + index * 0.1 }}
            className={cn(
              "whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all",
              filter === f
                ? "bg-gradient-to-r from-orange-500/80 to-red-500/80 text-white shadow-none hover:shadow-md"
                : "bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:hover:bg-stone-700"
            )}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </motion.button>
        ))}
      </motion.div>

      {/* Date Filter */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="flex flex-wrap items-center gap-4 bg-stone-50 dark:bg-stone-900/50 p-4 rounded-xl border border-stone-200 dark:border-stone-800"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-stone-500 dark:text-stone-400">Date Assigned:</span>
          <span className="text-sm text-stone-400">From</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm dark:border-stone-700 dark:bg-stone-800 text-stone-700 dark:text-stone-300 focus:outline-none focus:ring-1 focus:ring-orange-500"
          />
          <span className="text-sm text-stone-400">To</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm dark:border-stone-700 dark:bg-stone-800 text-stone-700 dark:text-stone-300 focus:outline-none focus:ring-1 focus:ring-orange-500"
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
      </motion.div>

      {/* Assignments List with Animations */}
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {filteredAssignments?.map((assignment, index) => {
            const dueInfo = getDaysUntil(assignment.dueDate);
            return (
              <motion.div
                key={assignment.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                layout
              >
                <BackgroundGradient containerClassName="rounded-2xl">
                  <motion.button
                    onClick={() => router.push(`/learner/assignments/${assignment.id}`)}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex w-full items-center justify-between rounded-2xl bg-white p-5 text-left dark:bg-stone-900"
                  >
                    <div className="flex items-center gap-4">
                      <motion.div
                        whileHover={{ rotate: 360 }}
                        transition={{ duration: 0.5 }}
                        className={cn(
                          "flex h-14 w-14 items-center justify-center rounded-xl",
                          assignment.status === "graded"
                            ? "bg-gradient-to-br from-green-400/70 to-emerald-500/70"
                            : assignment.status === "overdue"
                            ? "bg-gradient-to-br from-red-400/70 to-red-500/70"
                            : assignment.status === "submitted"
                            ? "bg-gradient-to-br from-blue-400/70 to-blue-500/70"
                            : "bg-gradient-to-br from-orange-400/70 to-orange-500/70"
                        )}
                      >
                        {assignment.status === "graded" ? (
                          <CheckCircle2 className="h-7 w-7 text-white" />
                        ) : assignment.status === "overdue" ? (
                          <AlertCircle className="h-7 w-7 text-white" />
                        ) : (
                          <ClipboardList className="h-7 w-7 text-white" />
                        )}
                      </motion.div>
                      <div>
                        <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                          {assignment.title}
                        </p>
                        <div className="mt-1 flex items-center gap-3 text-sm text-stone-500 dark:text-stone-400">
                          {assignment.course && <span>{assignment.course.title}</span>}
                          {assignment.course && assignment.cohort && <span>•</span>}
                          {assignment.cohort && <span>{assignment.cohort.name}</span>}
                        </div>
                        <div className="mt-1 flex items-center gap-3 text-sm">
                          <span className="flex items-center gap-1 text-stone-500 dark:text-stone-400">
                            {getSubmissionIcon(assignment.submissionType)}
                            {assignment.submissionType}
                          </span>
                          <span className="text-stone-400">•</span>
                          <span
                            className={cn(
                              "flex items-center gap-1 font-medium",
                              dueInfo.isOverdue ? "text-red-600 dark:text-red-400" : "text-stone-500 dark:text-stone-400"
                            )}
                          >
                            <Calendar className="h-3.5 w-3.5" />
                            {dueInfo.text}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        {getStatusBadge(assignment.status)}
                        {assignment.submission && assignment.submission.score !== null && (
                          <motion.p
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 0.2 }}
                            className="mt-2 text-sm font-bold text-neutral-900 dark:text-neutral-100"
                          >
                            {assignment.submission.score}/{assignment.maxScore} points
                          </motion.p>
                        )}
                      </div>
                      <motion.div
                        animate={{ x: [0, 5, 0] }}
                        transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 1 }}
                      >
                        <ChevronRight className="h-5 w-5 text-stone-400" />
                      </motion.div>
                    </div>
                  </motion.button>
                </BackgroundGradient>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {data?.pagination && data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            disabled={page === 1}
            className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300"
          >
            Previous
          </button>
          <span className="text-sm text-stone-500">
            Page {page} of {data.pagination.totalPages}
          </span>
          <button
            onClick={() => setPage((prev) => Math.min(data.pagination!.totalPages, prev + 1))}
            disabled={page === data.pagination.totalPages}
            className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300"
          >
            Next
          </button>
        </div>
      )}

      {/* Empty State */}
      {filteredAssignments?.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900"
        >
          <motion.div
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <ClipboardList className="mx-auto h-16 w-16 text-stone-300 dark:text-stone-600" />
          </motion.div>
          <h3 className="mt-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            No assignments found
          </h3>
          <p className="mt-2 text-stone-500 dark:text-stone-400">
            {filter === "all"
              ? "You don't have any assignments yet."
              : `No ${filter} assignments found.`}
          </p>
        </motion.div>
      )}
    </div>
  );
}
