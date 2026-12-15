"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  UsersRound,
  Calendar,
  ChevronRight,
  Clock,
  BookOpen,
  User,
  MapPin,
  CheckCircle2,
  Users,
} from "lucide-react";
import { AnimatedGridItem } from "@/app/components/ui/animated-card";
import { BackgroundGradient } from "@/app/components/ui/background-gradient";
import { cn } from "@/app/lib/utils";

interface Cohort {
  id: string;
  name: string;
  description: string | null;
  status: string;
  startDate: string;
  endDate: string;
  maxLearners: number;
  currentLearners: number;
  course: {
    id: string;
    title: string;
    thumbnailUrl: string | null;
  };
  mentor: {
    id: string;
    name: string;
    avatarUrl: string | null;
  } | null;
  enrollment: {
    id: string;
    progress: number;
    score: number;
    enrolledAt: string;
    completedAt: string | null;
  };
  upcomingSessions: number;
  pendingAssignments: number;
}

interface CohortsData {
  cohorts: Cohort[];
  summary: {
    total: number;
    active: number;
    completed: number;
    upcoming: number;
  };
}

export default function LearnerCohortsPage() {
  const router = useRouter();
  const [data, setData] = useState<CohortsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    async function fetchCohorts() {
      try {
        const res = await fetch("/api/learner/cohorts");
        if (res.ok) {
          const cohortsData = await res.json();
          setData(cohortsData);
        }
      } catch (error) {
        console.error("Failed to fetch cohorts:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchCohorts();
  }, []);

  const filteredCohorts = data?.cohorts.filter((cohort) => {
    if (filter === "all") return true;
    return cohort.status === filter;
  });

  const getStatusBadge = (status: string, completedAt: string | null) => {
    if (completedAt) {
      return (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="rounded-full bg-gradient-to-r from-green-400/70 to-emerald-500/70 px-3 py-1 text-xs font-medium text-white shadow-sm"
        >
          Completed
        </motion.span>
      );
    }
    const styles: Record<string, string> = {
      active: "bg-gradient-to-r from-blue-400/70 to-blue-500/70 text-white",
      upcoming: "bg-gradient-to-r from-yellow-400/70 to-orange-400/70 text-white",
      completed: "bg-gradient-to-r from-stone-300/70 to-stone-400/70 text-white",
    };
    return (
      <motion.span
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className={cn("rounded-full px-3 py-1 text-xs font-medium shadow-sm", styles[status] || styles.upcoming)}
      >
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </motion.span>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getDaysRemaining = (endDate: string) => {
    const now = new Date();
    const end = new Date(endDate);
    const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (diff < 0) return null;
    if (diff === 0) return "Ends today";
    if (diff === 1) return "1 day left";
    return `${diff} days left`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="h-8 w-8 rounded-full border-4 border-stone-200 border-t-blue-500"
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
            My Cohorts
          </h1>
          <motion.div
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 2 }}
          >
            <Users className="h-7 w-7 text-blue-500" />
          </motion.div>
        </div>
        <p className="mt-2 text-stone-500 dark:text-stone-400">
          View your enrolled cohorts and class schedules
        </p>
      </motion.div>

      {/* Summary Stats with Acernity UI */}
      {data && (
        <div className="grid gap-4 sm:grid-cols-4">
          <AnimatedGridItem index={0}>
            <motion.div
              whileHover={{ scale: 1.05, y: -5 }}
              className="group relative overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-br from-white to-stone-50 p-5 dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-purple-400/70 to-purple-500/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Total Cohorts</p>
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
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-blue-400/70 to-blue-500/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Active</p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="mt-1 text-3xl font-bold text-blue-600 dark:text-blue-400"
                >
                  {data.summary.active}
                </motion.p>
              </div>
            </motion.div>
          </AnimatedGridItem>

          <AnimatedGridItem index={2}>
            <motion.div
              whileHover={{ scale: 1.05, y: -5 }}
              className="group relative overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-br from-white to-stone-50 p-5 dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-green-400/70 to-emerald-500/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Completed</p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="mt-1 text-3xl font-bold text-green-600 dark:text-green-400"
                >
                  {data.summary.completed}
                </motion.p>
              </div>
            </motion.div>
          </AnimatedGridItem>

          <AnimatedGridItem index={3}>
            <motion.div
              whileHover={{ scale: 1.05, y: -5 }}
              className="group relative overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-br from-white to-stone-50 p-5 dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-yellow-400/70 to-orange-400/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Upcoming</p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="mt-1 text-3xl font-bold text-yellow-600 dark:text-yellow-400"
                >
                  {data.summary.upcoming}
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
        transition={{ delay: 0.6 }}
        className="flex gap-2"
      >
        {["all", "active", "upcoming", "completed"].map((f, index) => (
          <motion.button
            key={f}
            onClick={() => setFilter(f)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.7 + index * 0.1 }}
            className={cn(
              "rounded-lg px-4 py-2 text-sm font-medium transition-all",
              filter === f
                ? "bg-gradient-to-r from-blue-500/80 to-indigo-500/80 text-white shadow-none hover:shadow-md"
                : "bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:hover:bg-stone-700"
            )}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </motion.button>
        ))}
      </motion.div>

      {/* Cohorts List with Animations */}
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {filteredCohorts?.map((cohort, index) => {
            const daysRemaining = getDaysRemaining(cohort.endDate);

            return (
              <motion.div
                key={cohort.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                layout
              >
                <BackgroundGradient containerClassName="rounded-2xl">
                  <motion.button
                    onClick={() => router.push(`/learner/cohorts/${cohort.id}`)}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex w-full items-center justify-between rounded-2xl bg-white p-6 text-left dark:bg-stone-900"
                  >
                    <div className="flex items-start gap-4">
                      {/* Course Thumbnail with Animation */}
                      <motion.div
                        whileHover={{ scale: 1.05 }}
                        className="h-16 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-stone-100 dark:bg-stone-800"
                      >
                        {cohort.course.thumbnailUrl ? (
                          <img
                            src={cohort.course.thumbnailUrl}
                            alt={cohort.course.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <BookOpen className="h-6 w-6 text-stone-300 dark:text-stone-600" />
                          </div>
                        )}
                      </motion.div>

                      <div className="flex-1">
                        <div className="mb-2 flex items-center gap-2">
                          {getStatusBadge(cohort.status, cohort.enrollment.completedAt)}
                          {daysRemaining && cohort.status === "active" && (
                            <motion.span
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="text-xs font-medium text-stone-500 dark:text-stone-400"
                            >
                              {daysRemaining}
                            </motion.span>
                          )}
                        </div>

                        <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                          {cohort.name}
                        </h3>

                        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                          {cohort.course.title}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-stone-500 dark:text-stone-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {formatDate(cohort.startDate)} - {formatDate(cohort.endDate)}
                          </span>
                          <span className="flex items-center gap-1">
                            <UsersRound className="h-4 w-4" />
                            {cohort.currentLearners} learners
                          </span>
                          {cohort.mentor && (
                            <span className="flex items-center gap-1">
                              <User className="h-4 w-4" />
                              {cohort.mentor.name}
                            </span>
                          )}
                        </div>

                        {/* Animated Progress Bar */}
                        {cohort.status === "active" && (
                          <div className="mt-4">
                            <div className="mb-1 flex items-center justify-between text-xs">
                              <span className="text-stone-500 dark:text-stone-400">Progress</span>
                              <span className="font-medium text-neutral-900 dark:text-neutral-100">
                                {cohort.enrollment.progress}%
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${cohort.enrollment.progress}%` }}
                                transition={{ duration: 1, delay: index * 0.1 + 0.3 }}
                                className="h-full bg-gradient-to-r from-blue-400/80 to-indigo-500/80"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      {/* Quick Stats with Animations */}
                      <div className="hidden space-y-2 text-right sm:block">
                        {cohort.upcomingSessions > 0 && (
                          <motion.div
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 + 0.2 }}
                            className="flex items-center justify-end gap-2 text-sm"
                          >
                            <span className="text-stone-500 dark:text-stone-400">
                              {cohort.upcomingSessions} upcoming session{cohort.upcomingSessions !== 1 ? "s" : ""}
                            </span>
                            <Clock className="h-4 w-4 text-blue-500" />
                          </motion.div>
                        )}
                        {cohort.pendingAssignments > 0 && (
                          <motion.div
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 + 0.3 }}
                            className="flex items-center justify-end gap-2 text-sm"
                          >
                            <span className="text-stone-500 dark:text-stone-400">
                              {cohort.pendingAssignments} pending assignment{cohort.pendingAssignments !== 1 ? "s" : ""}
                            </span>
                            <motion.div
                              animate={{ scale: [1, 1.2, 1] }}
                              transition={{ duration: 2, repeat: Infinity }}
                              className="h-2 w-2 rounded-full bg-yellow-500"
                            />
                          </motion.div>
                        )}
                        {cohort.enrollment.completedAt && (
                          <motion.div
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 + 0.4 }}
                            className="flex items-center justify-end gap-2 text-sm"
                          >
                            <span className="font-medium text-green-600 dark:text-green-400">
                              Score: {cohort.enrollment.score}%
                            </span>
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                          </motion.div>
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

      {/* Empty State */}
      {filteredCohorts?.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900"
        >
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <UsersRound className="mx-auto h-16 w-16 text-stone-300 dark:text-stone-600" />
          </motion.div>
          <h3 className="mt-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            No cohorts found
          </h3>
          <p className="mt-2 text-stone-500 dark:text-stone-400">
            {filter === "all"
              ? "You are not enrolled in any cohorts yet."
              : `No ${filter} cohorts found.`}
          </p>
        </motion.div>
      )}
    </div>
  );
}
