"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileQuestion,
  Clock,
  ChevronRight,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Trophy,
  Brain,
} from "lucide-react";
import { AnimatedGridItem } from "@/app/components/ui/animated-card";
import { BackgroundGradient } from "@/app/components/ui/background-gradient";
import { cn } from "@/app/lib/utils";

interface Assessment {
  id: string;
  title: string;
  description: string | null;
  type: string;
  duration: number;
  passingScore: number;
  maxAttempts: number;
  questionCount: number;
  cohort: { id: string; name: string };
  course: { id: string; title: string };
  status: string;
  available: boolean;
  availabilityMessage: string;
  canAttempt: boolean;
  attemptsUsed: number;
  inProgressAttempt: { id: string; startedAt: string } | null;
  bestAttempt: {
    id: string;
    score: number | null;
    percentage: number | null;
    passed: boolean | null;
    submittedAt: string | null;
  } | null;
}

interface AssessmentsData {
  assessments: Assessment[];
  summary: {
    total: number;
    available: number;
    inProgress: number;
    completed: number;
    passed: number;
  };
}

export default function LearnerAssessmentsPage() {
  const router = useRouter();
  const [data, setData] = useState<AssessmentsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    async function fetchAssessments() {
      try {
        const res = await fetch("/api/learner/assessments");
        if (res.ok) {
          const assessmentsData = await res.json();
          setData(assessmentsData);
        }
      } catch (error) {
        console.error("Failed to fetch assessments:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchAssessments();
  }, []);

  const filteredAssessments = data?.assessments.filter((assessment) => {
    if (filter === "all") return true;
    return assessment.status === filter;
  });

  const getStatusIcon = (assessment: Assessment) => {
    if (assessment.bestAttempt?.passed) {
      return <CheckCircle2 className="h-7 w-7 text-white" />;
    }
    if (assessment.bestAttempt && !assessment.bestAttempt.passed) {
      return <XCircle className="h-7 w-7 text-white" />;
    }
    if (assessment.status === "in_progress") {
      return <Clock className="h-7 w-7 text-white" />;
    }
    return <FileQuestion className="h-7 w-7 text-white" />;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="h-8 w-8 rounded-full border-4 border-stone-200 border-t-purple-500"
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
            Assessments
          </h1>
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 2 }}
          >
            <Brain className="h-7 w-7 text-purple-500" />
          </motion.div>
        </div>
        <p className="mt-2 text-stone-500 dark:text-stone-400">
          Take quizzes and exams to test your knowledge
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
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-blue-400/70 to-blue-500/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Available</p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="mt-1 text-3xl font-bold text-blue-600 dark:text-blue-400"
                >
                  {data.summary.available}
                </motion.p>
              </div>
            </motion.div>
          </AnimatedGridItem>

          <AnimatedGridItem index={2}>
            <motion.div
              whileHover={{ scale: 1.05, y: -5 }}
              className="group relative overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-br from-white to-stone-50 p-5 dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-yellow-400/70 to-orange-400/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">In Progress</p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="mt-1 text-3xl font-bold text-yellow-600 dark:text-yellow-400"
                >
                  {data.summary.inProgress}
                </motion.p>
              </div>
            </motion.div>
          </AnimatedGridItem>

          <AnimatedGridItem index={3}>
            <motion.div
              whileHover={{ scale: 1.05, y: -5 }}
              className="group relative overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-br from-white to-stone-50 p-5 dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-stone-300/70 to-stone-400/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Completed</p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="mt-1 text-3xl font-bold text-stone-600 dark:text-stone-400"
                >
                  {data.summary.completed}
                </motion.p>
              </div>
            </motion.div>
          </AnimatedGridItem>

          <AnimatedGridItem index={4}>
            <motion.div
              whileHover={{ scale: 1.05, y: -5 }}
              className="group relative overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-br from-white to-stone-50 p-5 dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-green-400/70 to-emerald-500/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Passed</p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                  className="mt-1 text-3xl font-bold text-green-600 dark:text-green-400"
                >
                  {data.summary.passed}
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
        {["all", "available", "in_progress", "completed"].map((f, index) => (
          <motion.button
            key={f}
            onClick={() => setFilter(f)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.8 + index * 0.1 }}
            className={cn(
              "whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all",
              filter === f
                ? "bg-gradient-to-r from-purple-500/80 to-indigo-500/80 text-white shadow-none hover:shadow-md"
                : "bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:hover:bg-stone-700"
            )}
          >
            {f === "in_progress" ? "In Progress" : f.charAt(0).toUpperCase() + f.slice(1)}
          </motion.button>
        ))}
      </motion.div>

      {/* Assessments List with Animations */}
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {filteredAssessments?.map((assessment, index) => (
            <motion.div
              key={assessment.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              layout
            >
              <BackgroundGradient containerClassName="rounded-2xl">
                <motion.button
                  onClick={() => router.push(`/learner/assessments/${assessment.id}`)}
                  disabled={!assessment.available && !assessment.inProgressAttempt}
                  whileHover={assessment.available || assessment.inProgressAttempt ? { y: -3 } : {}}
                  whileTap={assessment.available || assessment.inProgressAttempt ? { scale: 0.98 } : {}}
                  className={cn(
                    "flex w-full items-center justify-between rounded-2xl bg-white p-5 text-left dark:bg-stone-900",
                    !assessment.available && !assessment.inProgressAttempt && "opacity-60 cursor-not-allowed"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <motion.div
                      whileHover={assessment.available || assessment.inProgressAttempt ? { rotate: 360 } : {}}
                      transition={{ duration: 0.5 }}
                      className={cn(
                        "flex h-14 w-14 items-center justify-center rounded-xl",
                        assessment.bestAttempt?.passed
                          ? "bg-gradient-to-br from-green-400/70 to-emerald-500/70"
                          : assessment.status === "in_progress"
                          ? "bg-gradient-to-br from-blue-400/70 to-blue-500/70"
                          : assessment.bestAttempt && !assessment.bestAttempt.passed
                          ? "bg-gradient-to-br from-red-400/70 to-red-500/70"
                          : "bg-gradient-to-br from-purple-400/70 to-indigo-500/70"
                      )}
                    >
                      {getStatusIcon(assessment)}
                    </motion.div>
                    <div>
                      <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                        {assessment.title}
                      </p>
                      <div className="mt-1 flex items-center gap-3 text-sm text-stone-500 dark:text-stone-400">
                        <span>{assessment.course.title}</span>
                        <span>•</span>
                        <span>{assessment.cohort.name}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-sm text-stone-500 dark:text-stone-400">
                        <span className="flex items-center gap-1">
                          <FileQuestion className="h-3.5 w-3.5" />
                          {assessment.questionCount} questions
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {assessment.duration} min
                        </span>
                        <span>•</span>
                        <span className="font-medium">Pass: {assessment.passingScore}%</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      {assessment.bestAttempt ? (
                        <div>
                          <div className="flex items-center gap-2">
                            <motion.span
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              className={cn(
                                "rounded-full px-3 py-1 text-xs font-medium shadow-sm",
                                assessment.bestAttempt.passed
                                  ? "bg-gradient-to-r from-green-400/70 to-emerald-500/70 text-white"
                                  : "bg-gradient-to-r from-red-400/70 to-red-500/70 text-white"
                              )}
                            >
                              {assessment.bestAttempt.percentage}%
                            </motion.span>
                            {assessment.bestAttempt.passed && (
                              <motion.div
                                animate={{ rotate: [0, 10, -10, 0] }}
                                transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                              >
                                <Trophy className="h-5 w-5 text-yellow-500" />
                              </motion.div>
                            )}
                          </div>
                          <p className="mt-1 text-xs font-medium text-stone-500 dark:text-stone-400">
                            {assessment.attemptsUsed}/{assessment.maxAttempts} attempts
                          </p>
                        </div>
                      ) : assessment.inProgressAttempt ? (
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="rounded-full bg-gradient-to-r from-blue-400/70 to-blue-500/70 px-3 py-1 text-xs font-medium text-white shadow-sm"
                        >
                          In Progress
                        </motion.span>
                      ) : !assessment.available ? (
                        <span className="text-xs text-stone-500 dark:text-stone-400">
                          {assessment.availabilityMessage}
                        </span>
                      ) : (
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="rounded-full bg-gradient-to-r from-stone-300/70 to-stone-400/70 px-3 py-1 text-xs font-medium text-white shadow-sm"
                        >
                          Not started
                        </motion.span>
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
          ))}
        </AnimatePresence>
      </div>

      {/* Empty State */}
      {filteredAssessments?.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900"
        >
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <FileQuestion className="mx-auto h-16 w-16 text-stone-300 dark:text-stone-600" />
          </motion.div>
          <h3 className="mt-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            No assessments found
          </h3>
          <p className="mt-2 text-stone-500 dark:text-stone-400">
            {filter === "all"
              ? "You don't have any assessments yet."
              : `No ${filter.replace("_", " ")} assessments found.`}
          </p>
        </motion.div>
      )}
    </div>
  );
}
