"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  Clock,
  Users,
  ChevronRight,
  Play,
  CheckCircle2,
  Calendar,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { AnimatedCard, AnimatedGridItem } from "@/app/components/ui/animated-card";
import { BackgroundGradient } from "@/app/components/ui/background-gradient";
import { cn } from "@/app/lib/utils";

interface Course {
  id: string;
  title: string;
  description: string | null;
  duration: string;
  type: string;
  thumbnailUrl: string | null;
  moduleCount: number;
  enrollment: {
    id: string;
    cohortId: string;
    cohortName: string;
    progress: number;
    score: number;
    status: string;
    enrolledAt: string;
    completedAt: string | null;
  };
  cohort: {
    id: string;
    name: string;
    status: string;
    startDate: string;
    endDate: string;
    mentor: {
      id: string;
      name: string;
      avatarUrl: string | null;
    } | null;
  };
}

interface CoursesData {
  courses: Course[];
  summary: {
    total: number;
    active: number;
    completed: number;
    upcoming: number;
  };
}

export default function LearnerCoursesPage() {
  const router = useRouter();
  const [data, setData] = useState<CoursesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    async function fetchCourses() {
      try {
        const res = await fetch("/api/learner/courses");
        if (res.ok) {
          const coursesData = await res.json();
          setData(coursesData);
        }
      } catch (error) {
        console.error("Failed to fetch courses:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchCourses();
  }, []);

  const filteredCourses = data?.courses.filter((course) => {
    if (filter === "all") return true;
    if (filter === "active") return course.cohort.status === "active";
    if (filter === "completed") return course.enrollment.completedAt !== null;
    if (filter === "upcoming") return course.cohort.status === "upcoming";
    return true;
  });

  const getStatusBadge = (course: Course) => {
    if (course.enrollment.completedAt) {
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
    if (course.cohort.status === "active") {
      return (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="rounded-full bg-gradient-to-r from-blue-400/70 to-blue-500/70 px-3 py-1 text-xs font-medium text-white shadow-sm"
        >
          In Progress
        </motion.span>
      );
    }
    return (
      <motion.span
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="rounded-full bg-gradient-to-r from-stone-300/70 to-stone-400/70 px-3 py-1 text-xs font-medium text-white shadow-sm"
      >
        Upcoming
      </motion.span>
    );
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
            My Courses
          </h1>
          <motion.div
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
          >
            <BookOpen className="h-7 w-7 text-blue-500" />
          </motion.div>
        </div>
        <p className="mt-2 text-stone-500 dark:text-stone-400">
          View and continue your enrolled courses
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
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">
                  Total Courses
                </p>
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
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">
                  Completed
                </p>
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
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-orange-400/70 to-orange-500/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">
                  Upcoming
                </p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="mt-1 text-3xl font-bold text-stone-600 dark:text-stone-400"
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
        {["all", "active", "completed", "upcoming"].map((f, index) => (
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

      {/* Courses Grid with Animations */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {filteredCourses?.map((course, index) => (
            <motion.div
              key={course.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
              layout
            >
              <BackgroundGradient containerClassName="rounded-2xl h-full">
                <motion.button
                  onClick={() => router.push(`/learner/courses/${course.id}`)}
                  whileHover={{ y: -5 }}
                  whileTap={{ scale: 0.98 }}
                  className="group h-full w-full rounded-2xl bg-white text-left dark:bg-stone-900"
                >
                  {/* Thumbnail */}
                  <div className="relative aspect-video w-full overflow-hidden rounded-t-2xl bg-stone-100 dark:bg-stone-800">
                    {course.thumbnailUrl ? (
                      <motion.img
                        whileHover={{ scale: 1.05 }}
                        transition={{ duration: 0.3 }}
                        src={course.thumbnailUrl}
                        alt={course.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <BookOpen className="h-12 w-12 text-stone-300 dark:text-stone-600" />
                      </div>
                    )}
                    {/* Animated Progress Overlay */}
                    <div className="absolute bottom-0 left-0 right-0 h-2 bg-stone-200/50 backdrop-blur-sm dark:bg-stone-700/50">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${course.enrollment.progress}%` }}
                        transition={{ duration: 1, delay: index * 0.1 + 0.5 }}
                        className="h-full bg-gradient-to-r from-blue-400/80 to-indigo-500/80 shadow-lg"
                      />
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-5">
                    <div className="mb-3 flex items-start justify-between">
                      {getStatusBadge(course)}
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: index * 0.1 + 0.3 }}
                        className="text-sm font-bold text-neutral-900 dark:text-neutral-100"
                      >
                        {course.enrollment.progress}%
                      </motion.span>
                    </div>

                    <h3 className="mb-2 text-lg font-semibold text-neutral-900 transition-colors dark:text-neutral-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                      {course.title}
                    </h3>

                    <p className="mb-4 line-clamp-2 text-sm text-stone-500 dark:text-stone-400">
                      {course.description || "No description available"}
                    </p>

                    <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                      <div className="flex items-center gap-4">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {course.duration}
                        </span>
                        <span className="flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5" />
                          {course.moduleCount} modules
                        </span>
                      </div>
                      <motion.div
                        animate={{ x: [0, 5, 0] }}
                        transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 1 }}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </motion.div>
                    </div>

                    {/* Cohort Info */}
                    <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-4 dark:border-stone-800">
                      <div className="flex items-center gap-2">
                        {course.cohort.mentor?.avatarUrl ? (
                          <img
                            src={course.cohort.mentor.avatarUrl}
                            alt={course.cohort.mentor.name}
                            className="h-7 w-7 rounded-full ring-2 ring-stone-200 dark:ring-stone-700"
                          />
                        ) : (
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-stone-300/70 to-stone-400/70">
                            <Users className="h-4 w-4 text-white" />
                          </div>
                        )}
                        <span className="text-xs font-medium text-stone-600 dark:text-stone-400">
                          {course.cohort.mentor?.name || "No mentor assigned"}
                        </span>
                      </div>
                      <span className="text-xs text-stone-400 dark:text-stone-500">
                        {course.cohort.name}
                      </span>
                    </div>
                  </div>
                </motion.button>
              </BackgroundGradient>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Empty State */}
      {filteredCourses?.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900"
        >
          <motion.div
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <BookOpen className="mx-auto h-16 w-16 text-stone-300 dark:text-stone-600" />
          </motion.div>
          <h3 className="mt-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            No courses found
          </h3>
          <p className="mt-2 text-stone-500 dark:text-stone-400">
            {filter === "all"
              ? "You are not enrolled in any courses yet."
              : `No ${filter} courses found.`}
          </p>
        </motion.div>
      )}
    </div>
  );
}
