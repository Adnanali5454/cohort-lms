"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  Video,
  ClipboardList,
  Award,
  Calendar,
  ChevronRight,
  TrendingUp,
  CheckCircle2,
  Circle,
  Play,
  FileText,
  ExternalLink,
  Lock,
  ChevronDown,
  Flame,
  Target,
  Zap,
  Clock,
  Trophy,
  Star,
} from "lucide-react";
import { AnimatedCard, AnimatedGridItem } from "@/app/components/ui/animated-card";
import { cn } from "@/app/lib/utils";
import { canShowJoinButton } from "@/app/lib/session-status";
import LearnerOnboardingWizard from "@/app/components/onboarding/LearnerOnboardingWizard";

interface DashboardData {
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    onboardingCompleted: boolean;
    lastLogin: string | null;
  };
  enrollments: Array<{
    id: string;
    progress: number;
    score: number;
    status: string;
    enrolledAt: string;
    completedAt: string | null;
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
      course: {
        id: string;
        title: string;
        description: string | null;
        thumbnailUrl: string | null;
      };
    };
    modules: Array<{
      id: string;
      title: string;
      order: number;
      isCompleted: boolean;
      completedContentCount: number;
      totalContentCount: number;
      contents: Array<{
        id: string;
        title: string;
        type: string;
        duration: number | null;
        isCompleted: boolean;
        isLocked: boolean;
      }>;
    }>;
    contentProgress: {
      completed: number;
      total: number;
      percentage: number;
    };
    attendance: {
      attended: number;
      total: number;
      percentage: number;
    };
    assignments: {
      completed: number;
      total: number;
      pending: Array<{
        id: string;
        title: string;
        dueDate: string;
      }>;
    };
    assessments: {
      completed: number;
      total: number;
      averageScore: number;
      pending: Array<{
        id: string;
        title: string;
        duration: number;
        questionCount: number;
      }>;
    };
    upcomingSession: {
      id: string;
      title: string;
      scheduledAt: string;
      duration: number;
      meetingUrl: string | null;
      mentorName: string;
    } | null;
    announcements: Array<{
      id: string;
      title: string;
      content: string;
      priority: string;
      createdAt: string;
      authorName: string;
      isRead: boolean;
    }>;
    certificate: {
      id: string;
      certificateNumber: string;
      pdfUrl: string | null;
    } | null;
  }>;
  summary: {
    totalCourses: number;
    activeCourses: number;
    completedCourses: number;
    overallProgress: number;
  };
}

// A single, purposeful tone system — one indigo brand accent plus semantic
// colours used to mean something (positive / warning / info), replacing the
// old per-card rainbow gradients. Class strings are written in full so the
// Tailwind scanner keeps them.
const TONES = {
  brand: {
    badge: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300",
    glow: "bg-indigo-500",
  },
  positive: {
    badge: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300",
    glow: "bg-emerald-500",
  },
  warning: {
    badge: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300",
    glow: "bg-amber-500",
  },
  info: {
    badge: "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300",
    glow: "bg-sky-500",
  },
  neutral: {
    badge: "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300",
    glow: "bg-stone-400",
  },
} as const;
type Tone = keyof typeof TONES;

function SectionHeader({
  icon: Icon,
  title,
  tone = "brand",
  action,
}: {
  icon: React.ElementType;
  title: string;
  tone?: Tone;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex items-center gap-2.5">
      <span
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-lg",
          TONES[tone].badge
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <h2 className="text-base font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
        {title}
      </h2>
      {action && <div className="ml-auto">{action}</div>}
    </div>
  );
}

function ProgressRing({
  percentage,
  size = 140,
}: {
  percentage: number;
  size?: number;
}) {
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg className="rotate-[-90deg]" width={size} height={size}>
        <defs>
          <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-stone-200 dark:text-stone-800"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#progressGradient)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          className="drop-shadow-sm"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="text-3xl font-bold text-neutral-900 dark:text-neutral-100"
        >
          {percentage}%
        </motion.span>
        <span className="text-xs text-stone-500 dark:text-stone-400">Complete</span>
      </div>
    </div>
  );
}

function CompactStatCard({
  label,
  value,
  icon: Icon,
  tone = "brand",
  index = 0,
  onClick,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  tone?: Tone;
  index?: number;
  onClick?: () => void;
}) {
  const t = TONES[tone];
  return (
    <AnimatedGridItem index={index}>
      <motion.div
        whileHover={{ y: -3 }}
        whileTap={onClick ? { scale: 0.99 } : undefined}
        onClick={onClick}
        className={cn(
          "group relative h-full overflow-hidden rounded-2xl border border-stone-200 bg-white p-4 transition-colors hover:border-stone-300 dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-700",
          onClick && "cursor-pointer"
        )}
      >
        <div
          className={cn(
            "pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-[0.06] blur-2xl transition-opacity group-hover:opacity-[0.12]",
            t.glow
          )}
        />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">{label}</p>
            <p className="mt-1 truncate text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
              {value}
            </p>
          </div>
          <span
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
              t.badge
            )}
          >
            <Icon className="h-[18px] w-[18px]" />
          </span>
        </div>
      </motion.div>
    </AnimatedGridItem>
  );
}

function ModuleAccordion({
  module,
  onViewContent,
  index = 0,
}: {
  module: DashboardData["enrollments"][0]["modules"][0];
  onViewContent?: (contentId: string) => void;
  index?: number;
}) {
  const [isOpen, setIsOpen] = useState(!module.isCompleted);

  const getContentIcon = (
    type: string,
    isCompleted: boolean,
    isLocked: boolean
  ) => {
    if (isLocked) return <Lock className="h-4 w-4 text-stone-400" />;
    if (isCompleted)
      return <CheckCircle2 className="h-4 w-4 text-green-500" />;

    switch (type) {
      case "video":
        return <Play className="h-4 w-4 text-purple-500" />;
      case "document":
        return <FileText className="h-4 w-4 text-blue-500" />;
      case "link":
        return <ExternalLink className="h-4 w-4 text-orange-500" />;
      default:
        return <Circle className="h-4 w-4 text-stone-500" />;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900"
    >
      <motion.button
        whileHover={{ backgroundColor: "rgba(0,0,0,0.02)" }}
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between p-4 text-left transition-colors dark:hover:bg-stone-800/50"
      >
        <div className="flex items-center gap-3">
          {module.isCompleted ? (
            <div className="rounded-full bg-gradient-to-br from-green-400/80 to-emerald-600/80 p-1.5 shadow-sm">
              <CheckCircle2 className="h-5 w-5 text-white" />
            </div>
          ) : (
            <div className="rounded-full bg-gradient-to-br from-stone-300 to-stone-500 p-1.5">
              <Circle className="h-5 w-5 text-white" />
            </div>
          )}
          <div>
            <p className="font-semibold text-neutral-900 dark:text-neutral-100">
              {module.title}
            </p>
            <p className="text-sm text-stone-500 dark:text-stone-400">
              {module.completedContentCount}/{module.totalContentCount} completed
            </p>
          </div>
        </div>
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.3 }}
        >
          <ChevronDown className="h-5 w-5 text-stone-400" />
        </motion.div>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="border-t border-stone-200 bg-stone-50/50 dark:border-stone-800 dark:bg-stone-900/50">
              {module.contents.map((content, idx) => (
                <motion.button
                  key={content.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  whileHover={{ x: 4, backgroundColor: "rgba(0,0,0,0.03)" }}
                  onClick={() => !content.isLocked && onViewContent?.(content.id)}
                  disabled={content.isLocked}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                    content.isLocked
                      ? "cursor-not-allowed opacity-50"
                      : "dark:hover:bg-stone-800/50"
                  }`}
                >
                  {getContentIcon(content.type, content.isCompleted, content.isLocked)}
                  <div className="flex-1">
                    <p
                      className={`text-sm font-medium ${
                        content.isCompleted
                          ? "text-stone-500 line-through dark:text-stone-400"
                          : "text-neutral-900 dark:text-neutral-100"
                      }`}
                    >
                      {content.title}
                    </p>
                  </div>
                  {content.duration && (
                    <span className="flex items-center gap-1 text-xs text-stone-400">
                      <Clock className="h-3 w-3" />
                      {content.duration}m
                    </span>
                  )}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function LearnerPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const res = await fetch("/api/learner/dashboard");
        if (res.ok) {
          const dashboardData = await res.json();
          setData(dashboardData);
          const tourCompleted = typeof window !== "undefined" ? localStorage.getItem("lms_learner_tour_completed") : null;
          if (dashboardData.user.onboardingCompleted === false && !tourCompleted) {
            setShowOnboarding(true);
          }
        }
      } catch (error) {
        console.error("Failed to fetch dashboard:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboard();
  }, []);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const getDaysUntil = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diff = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (diff < 0) return "Overdue";
    if (diff === 0) return "Today";
    if (diff === 1) return "Tomorrow";
    return `${diff} days`;
  };

  const handleViewContent = (contentId: string) => {
    const courseId = data?.enrollments?.[0]?.cohort?.course?.id;
    if (courseId) {
      router.push(`/learner/courses/${courseId}`);
    }
  };

  const handleJoinSession = (session: DashboardData["enrollments"][0]["upcomingSession"]) => {
    if (session?.meetingUrl) {
      // Record attendance before opening the link (fire-and-forget).
      fetch("/api/learner/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: session.id }),
      }).catch(() => {});
      window.open(session.meetingUrl, "_blank");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="h-12 w-12 rounded-full border-4 border-stone-200 border-t-neutral-900 dark:border-stone-800 dark:border-t-neutral-100"
        />
      </div>
    );
  }

  const primaryEnrollment = data?.enrollments?.[0];
  const unreadAnnouncements = primaryEnrollment?.announcements?.filter((a) => !a.isRead) || [];
  const greetingHour = new Date().getHours();
  const greeting =
    greetingHour < 12 ? "Good morning" : greetingHour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-2xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900"
      >
        <div className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="relative">
          <p className="text-sm text-stone-500 dark:text-stone-400">{greeting},</p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 sm:text-3xl">
            {data?.user?.name?.split(" ")[0] || "Learner"} 👋
          </h1>
          {primaryEnrollment && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                <BookOpen className="h-3.5 w-3.5" />
                {primaryEnrollment.cohort.course.title}
              </span>
              <span className="inline-flex items-center rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                {primaryEnrollment.cohort.name}
              </span>
            </div>
          )}
        </div>
      </motion.div>

      {/* Compact Stats Grid */}
      <div className="grid gap-3 sm:grid-cols-3">
        <CompactStatCard
          label="Enrolled Courses"
          value={data?.summary?.totalCourses || 0}
          icon={BookOpen}
          tone="brand"
          index={0}
          onClick={() => router.push("/learner/courses")}
        />
        <CompactStatCard
          label="Pending Tasks"
          value={primaryEnrollment?.assignments?.pending?.length || 0}
          icon={ClipboardList}
          tone="warning"
          index={1}
          onClick={() => router.push("/learner/assignments")}
        />
        <CompactStatCard
          label="Certificates"
          value={data?.summary?.completedCourses || 0}
          icon={Award}
          tone="positive"
          index={2}
          onClick={() => router.push("/learner/certificates")}
        />
      </div>

      {primaryEnrollment && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Column - Main Content */}
          <div className="space-y-6 lg:col-span-2">
            {/* Progress Overview with Gradient */}
            <AnimatedCard delay={0.1}>
              <SectionHeader icon={Target} title="Your Progress" tone="brand" />
              <div className="flex flex-col items-center gap-8 sm:flex-row sm:items-center">
                <ProgressRing percentage={primaryEnrollment.contentProgress.percentage} />
                <div className="grid flex-1 grid-cols-2 gap-3 w-full">
                  <CompactStatCard
                    label="Attendance"
                    value={`${primaryEnrollment.attendance.attended}/${primaryEnrollment.attendance.total}`}
                    icon={Video}
                    tone="info"
                  />
                  <CompactStatCard
                    label="Attendance %"
                    value={`${primaryEnrollment.attendance.percentage}%`}
                    icon={TrendingUp}
                    tone="positive"
                  />
                  <CompactStatCard
                    label="Assignments"
                    value={`${primaryEnrollment.assignments.completed}/${primaryEnrollment.assignments.total}`}
                    icon={ClipboardList}
                    tone="warning"
                  />
                  <CompactStatCard
                    label="Last Active"
                    value={data?.user?.lastLogin ? new Date(data.user.lastLogin).toLocaleDateString(
                      "en-US",
                      {
                        month: "short",
                        day: "numeric",
                      }
                    ) : "N/A"}
                    icon={Clock}
                    tone="neutral"
                  />
                </div>
              </div>
            </AnimatedCard>

            {/* Course Modules */}
            <AnimatedCard delay={0.2}>
              <SectionHeader
                icon={BookOpen}
                title="Course Content"
                tone="brand"
                action={
                  <button
                    onClick={() => router.push(`/learner/courses/${primaryEnrollment.cohort.course.id}`)}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
                  >
                    View Course <ChevronRight className="h-4 w-4" />
                  </button>
                }
              />
              <div className="space-y-3">
                {primaryEnrollment.modules.map((module, index) => (
                  <ModuleAccordion
                    key={module.id}
                    module={module}
                    onViewContent={handleViewContent}
                    index={index}
                  />
                ))}
              </div>
            </AnimatedCard>
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            {/* Upcoming Session — Join button visible until end + 1h grace (BT-273) */}
            {primaryEnrollment.upcomingSession && (() => {
              const sessionEnded = !canShowJoinButton({
                scheduledAt: primaryEnrollment.upcomingSession.scheduledAt,
                duration: primaryEnrollment.upcomingSession.duration || 0,
                status: "scheduled",
              });
              // BT-341: surface a "Live now / Up next" cue on the upcoming card.
              const sessStart = new Date(primaryEnrollment.upcomingSession.scheduledAt).getTime();
              const sessEnd = sessStart + (primaryEnrollment.upcomingSession.duration || 0) * 60 * 1000;
              const now = Date.now();
              const isLiveNow = now >= sessStart && now < sessEnd;
              return (
              <AnimatedCard delay={0.15}>
                <SectionHeader
                  icon={Calendar}
                  title="Upcoming Session"
                  tone="brand"
                  action={
                    !sessionEnded ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                        <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                        {isLiveNow ? "Live now" : "Up next"}
                      </span>
                    ) : undefined
                  }
                />
                <div className="mb-4 space-y-2">
                  <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                    {primaryEnrollment.upcomingSession.title}
                  </p>
                  <div className="flex items-center gap-2 text-sm text-stone-500 dark:text-stone-400">
                    <Clock className="h-4 w-4" />
                    {formatDate(primaryEnrollment.upcomingSession.scheduledAt)}
                  </div>
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    with {primaryEnrollment.upcomingSession.mentorName}
                  </p>
                </div>
                {sessionEnded ? (
                  <div className="w-full rounded-lg bg-stone-100 px-4 py-2.5 text-center text-sm font-medium text-stone-500 dark:bg-stone-800 dark:text-stone-400">
                    Completed
                  </div>
                ) : (
                  <button
                    onClick={() => handleJoinSession(primaryEnrollment.upcomingSession)}
                    className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
                  >
                    Join Session
                  </button>
                )}
              </AnimatedCard>
              );
            })()}

            {/* Pending Tasks */}
            <AnimatedCard delay={0.3}>
              <SectionHeader icon={Flame} title="Pending Tasks" tone="warning" />
              <div className="space-y-2">
                {primaryEnrollment.assignments.pending.map((assignment, idx) => (
                  <motion.div
                    key={assignment.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    whileHover={{ x: -2 }}
                    className="flex items-start justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50/70 p-3 dark:border-stone-800 dark:bg-stone-800/30"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        {assignment.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                        <Clock className="h-3 w-3" /> Due: {getDaysUntil(assignment.dueDate)}
                      </p>
                    </div>
                    <button
                      onClick={() => router.push(`/learner/assignments/${assignment.id}`)}
                      className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
                    >
                      Submit
                    </button>
                  </motion.div>
                ))}
                {primaryEnrollment.assignments.pending.length === 0 && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-center text-sm text-stone-500 dark:text-stone-400 py-4"
                    >
                      🎉 No pending tasks!
                    </motion.p>
                  )}
              </div>
            </AnimatedCard>

            {/* Certificate */}
            {primaryEnrollment.certificate && (
              <AnimatedCard delay={0.4}>
                <div className="mb-4 flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300">
                    <Award className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                      Course Completed!
                    </p>
                    <p className="text-sm text-stone-500 dark:text-stone-400">
                      Your certificate is ready
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => router.push("/learner/certificates")}
                  className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
                >
                  View Certificate
                </button>
              </AnimatedCard>
            )}
          </div>
        </div>
      )}

      {/* No Enrollments State */}
      {!primaryEnrollment && !loading && (
        <AnimatedCard className="p-12 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-stone-100 dark:bg-stone-800">
            <BookOpen className="h-8 w-8 text-stone-400 dark:text-stone-500" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            No courses yet
          </h3>
          <p className="mt-2 text-stone-500 dark:text-stone-400">
            You are not enrolled in any courses. Contact your administrator to get started.
          </p>
        </AnimatedCard>
      )}

      {data && (
        <LearnerOnboardingWizard
          isOpen={showOnboarding}
          onClose={() => setShowOnboarding(false)}
          onComplete={() => setShowOnboarding(false)}
          userName={data.user.name}
        />
      )}


      {/* Setup Guide floating button */}
      {!showOnboarding && (
        <button
          onClick={() => setShowOnboarding(true)}
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-stone-100"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
          </svg>
          Setup Guide
        </button>
      )}
    </div>
  );
}
