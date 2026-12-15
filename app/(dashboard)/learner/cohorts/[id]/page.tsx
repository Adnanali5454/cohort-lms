"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  UsersRound,
  User,
  BookOpen,
  Video,
  ClipboardList,
  FileQuestion,
  Bell,
  CheckCircle2,
  ChevronRight,
  Play,
  Star,
  CheckCircle,
  Plus,
} from "lucide-react";
import { SessionFeedbackModal } from "@/app/components/learner/SessionFeedbackModal";
import { JoinButton } from "@/app/components/learner/JoinButton";

interface Session {
  id: string;
  title: string;
  description: string | null;
  scheduledAt: string;
  duration: number;
  meetingLink: string | null;
  recordingUrl: string | null;
  status: string;
  attended: boolean;
}

interface Assignment {
  id: string;
  title: string;
  dueDate: string;
  maxScore: number;
  status: string;
  submission: {
    id: string;
    status: string;
    score: number | null;
    submittedAt: string;
  } | null;
}

interface Assessment {
  id: string;
  title: string;
  type: string;
  duration: number;
  passingScore: number;
  status: string;
  bestScore: number | null;
  passed: boolean | null;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: string;
  createdAt: string;
  author?: {
    name: string;
    avatarUrl: string | null;
  } | null;
  isRead: boolean;
}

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
    description: string | null;
    thumbnailUrl: string | null;
    moduleCount: number;
  };
  mentor: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    mentorProfile?: {
      availabilityJson: any;
    } | null;
  } | null;
  enrollment: {
    id: string;
    progress: number;
    score: number;
    enrolledAt: string;
    completedAt: string | null;
  };
  upcomingSessions: Session[];
  recentSessions: Session[];
  pendingAssignments: Assignment[];
  completedAssignments: Assignment[];
  assessments: Assessment[];
  announcements: Announcement[];
  attendance: {
    total: number;
    attended: number;
    percentage: number;
  };
}

export default function LearnerCohortDetailPage() {
  const router = useRouter();
  const params = useParams();
  const cohortId = params.id as string;

  const [cohort, setCohort] = useState<Cohort | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "sessions" | "assignments" | "assessments" | "announcements">("overview");
  const [pendingFeedbackIds, setPendingFeedbackIds] = useState<Set<string>>(new Set());
  const [submittedFeedbackIds, setSubmittedFeedbackIds] = useState<Set<string>>(new Set());
  // True when this cohort's latest completed session is awaiting feedback —
  // the only condition that gates the Join button (BT-289).
  const [isCohortBlocked, setIsCohortBlocked] = useState(false);
  const [feedbackSession, setFeedbackSession] = useState<{ id: string; title: string } | null>(null);

  useEffect(() => {
    async function fetchCohort() {
      try {
        const res = await fetch(`/api/learner/cohorts/${cohortId}`);
        if (res.ok) {
          const data = await res.json();

          // Transform API response to match Cohort interface
          const transformedCohort = {
            ...data.cohort,
            course: {
              ...data.cohort.course,
              moduleCount: 0, // API doesn't return this, set default
            },
            currentLearners: data.cohort.learnerCount,
            enrollment: data.enrollment,
            upcomingSessions: data.sessions?.filter((s: Session) => new Date(s.scheduledAt) > new Date() && s.status !== 'completed') || [],
            recentSessions: data.sessions?.filter((s: Session) => s.status === 'completed') || [],
            pendingAssignments: data.assignments?.filter((a: { status: string }) => a.status === 'pending' || a.status === 'overdue') || [],
            completedAssignments: data.assignments?.filter((a: { status: string }) => a.status === 'submitted' || a.status === 'graded') || [],
            assessments: data.assessments || [],
            announcements: data.announcements || [],
            attendance: {
              total: data.stats?.sessionsTotal || 0,
              attended: data.stats?.sessionsAttended || 0,
              percentage: data.stats?.attendancePercentage || 0,
            },
          };

          setCohort(transformedCohort);
        }
      } catch (error) {
        console.error("Failed to fetch cohort:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchCohort();
  }, [cohortId]);

  const fetchFeedbackStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/learner/feedback-status");
      if (res.ok) {
        const data = await res.json();
        setPendingFeedbackIds(new Set(data.pendingSessionIds ?? []));
        setSubmittedFeedbackIds(new Set(data.submittedSessionIds ?? []));
        const blocking: string[] = data.blockingCohortIds ?? [];
        setIsCohortBlocked(blocking.includes(cohortId));
      }
    } catch (err) {
      console.error("Failed to fetch feedback status:", err);
    }
  }, [cohortId]);

  useEffect(() => {
    fetchFeedbackStatus();
  }, [fetchFeedbackStatus]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      active: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
      upcoming: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
      completed: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
      scheduled: "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-400",
      live: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    };
    return (
      <span className={`rounded-full px-2 py-1 text-xs font-medium ${styles[status] || styles.scheduled}`}>
        {status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown'}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-neutral-900" />
      </div>
    );
  }

  if (!cohort) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
            Cohort not found
          </h2>
          <button
            onClick={() => router.push("/learner/cohorts")}
            className="mt-4 text-blue-600 hover:underline dark:text-blue-400"
          >
            Back to Cohorts
          </button>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "sessions", label: "Sessions", count: cohort?.upcomingSessions?.length || 0 },
    { id: "assignments", label: "Assignments", count: cohort?.pendingAssignments?.length || 0 },
    { id: "assessments", label: "Assessments", count: cohort?.assessments?.length || 0 },
    { id: "announcements", label: "Announcements", count: cohort?.announcements?.filter(a => !a.isRead).length || 0 },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="-mx-4 -mt-6 border-b border-stone-200 bg-white px-4 py-6 dark:border-stone-800 dark:bg-stone-900 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex items-start gap-4">
            <button
              onClick={() => router.push("/learner/cohorts")}
              className="mt-1 rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <ArrowLeft className="h-5 w-5 text-stone-500" />
            </button>

            <div className="flex-1">
              <div className="mb-2 flex items-center gap-2">
                {getStatusBadge(cohort?.status || 'active')}
              </div>
              <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                {cohort?.name || 'Loading...'}
              </h1>
              <p className="mt-1 text-stone-500 dark:text-stone-400">
                {cohort?.course?.title || ''}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-stone-500 dark:text-stone-400">
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {cohort?.startDate && cohort?.endDate ? `${formatDate(cohort.startDate)} - ${formatDate(cohort.endDate)}` : 'N/A'}
                </span>
                <span className="flex items-center gap-1">
                  <UsersRound className="h-4 w-4" />
                  {cohort?.currentLearners || 0} learners
                </span>
                {cohort?.mentor && (
                  <span className="flex items-center gap-1">
                    <User className="h-4 w-4" />
                    Mentor: {cohort.mentor.name}
                  </span>
                )}
              </div>
            </div>

            {/* Progress Circle */}
            <div className="hidden text-center sm:block">
              <div className="relative h-20 w-20">
                <svg className="h-20 w-20 -rotate-90">
                  <circle
                    cx="40"
                    cy="40"
                    r="36"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="none"
                    className="text-stone-200 dark:text-stone-700"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r="36"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="none"
                    strokeDasharray={`${(cohort?.enrollment?.progress || 0) * 2.26} 226`}
                    className="text-neutral-900 dark:text-neutral-100"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-bold text-neutral-900 dark:text-neutral-100">
                    {cohort?.enrollment?.progress || 0}%
                  </span>
                </div>
              </div>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">Progress</p>
            </div>
          </div>

        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? "border-neutral-900 text-neutral-900 dark:border-neutral-100 dark:text-neutral-100"
                  : "border-transparent text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-300"
              }`}
            >
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs dark:bg-stone-800">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Tab */}
      {activeTab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Column */}
          <div className="space-y-6 lg:col-span-2">
              {/* Course Info */}
              <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                <h2 className="mb-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                  Course
                </h2>
                <div className="flex gap-4">
                  <div className="h-24 w-36 flex-shrink-0 overflow-hidden rounded-lg bg-stone-100 dark:bg-stone-800">
                    {cohort.course.thumbnailUrl ? (
                      <img
                        src={cohort.course.thumbnailUrl}
                        alt={cohort.course.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <BookOpen className="h-8 w-8 text-stone-300 dark:text-stone-600" />
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="font-medium text-neutral-900 dark:text-neutral-100">
                      {cohort.course.title}
                    </h3>
                    <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                      {cohort.course.description || "No description available"}
                    </p>
                    <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                      {cohort.course.moduleCount} modules
                    </p>
                    <button
                      onClick={() => router.push(`/learner/courses/${cohort.course.id}`)}
                      className="mt-2 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      View Course
                    </button>
                  </div>
                </div>
              </div>

              {/* Upcoming Sessions */}
              {cohort.upcomingSessions.length > 0 && (
                <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                      Upcoming Sessions
                    </h2>
                    <button
                      onClick={() => setActiveTab("sessions")}
                      className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      View all
                    </button>
                  </div>
                  <div className="space-y-3">
                    {cohort.upcomingSessions.slice(0, 3).map((session) => (
                      <div
                        key={session.id}
                        className="flex items-center justify-between rounded-lg border border-stone-200 p-4 dark:border-stone-700"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                            <Video className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div>
                            <p className="font-medium text-neutral-900 dark:text-neutral-100">
                              {session.title}
                            </p>
                            <p className="text-sm text-stone-500 dark:text-stone-400">
                              {formatDateTime(session.scheduledAt)} • {session.duration} min
                            </p>
                          </div>
                        </div>
                        <JoinButton
                          meetingLink={session.meetingLink}
                          hasPendingFeedback={isCohortBlocked}
                          isLive={session.status === "in_progress"}
                          size="md"
                          sessionId={session.id}
                          scheduledAt={session.scheduledAt}
                          durationMinutes={session.duration}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Pending Assignments */}
              {cohort.pendingAssignments.length > 0 && (
                <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                      Pending Assignments
                    </h2>
                    <button
                      onClick={() => setActiveTab("assignments")}
                      className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      View all
                    </button>
                  </div>
                  <div className="space-y-3">
                    {cohort.pendingAssignments.slice(0, 3).map((assignment) => (
                      <button
                        key={assignment.id}
                        onClick={() => router.push(`/learner/assignments/${assignment.id}`)}
                        className="flex w-full items-center justify-between rounded-lg border border-stone-200 p-4 text-left hover:border-stone-300 dark:border-stone-700 dark:hover:border-stone-600"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-100 dark:bg-yellow-900/30">
                            <ClipboardList className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                          </div>
                          <div>
                            <p className="font-medium text-neutral-900 dark:text-neutral-100">
                              {assignment.title}
                            </p>
                            <p className="text-sm text-stone-500 dark:text-stone-400">
                              Due {formatDate(assignment.dueDate)}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="h-5 w-5 text-stone-400" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Mentor Card */}
              {cohort.mentor && (
                <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                  <h2 className="mb-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                    Your Mentor
                  </h2>
                  <div className="flex items-center gap-4">
                    {cohort.mentor.avatarUrl ? (
                      <img
                        src={cohort.mentor.avatarUrl}
                        alt={cohort.mentor.name}
                        className="h-14 w-14 rounded-full"
                      />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-stone-200 dark:bg-stone-700">
                        <User className="h-6 w-6 text-stone-500" />
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-neutral-900 dark:text-neutral-100">
                        {cohort.mentor.name}
                      </p>
                      <p className="text-sm text-stone-500 dark:text-stone-400">
                        {cohort.mentor.email}
                      </p>
                    </div>
                  </div>

                </div>
              )}

              {/* Attendance Stats */}
              <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                <h2 className="mb-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                  Attendance
                </h2>
                <div className="text-center">
                  <div className="text-4xl font-bold text-neutral-900 dark:text-neutral-100">
                    {cohort.attendance.percentage}%
                  </div>
                  <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                    {cohort.attendance.attended} of {cohort.attendance.total} sessions attended
                  </p>
                </div>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                  <div
                    className="h-full bg-green-500"
                    style={{ width: `${cohort.attendance.percentage}%` }}
                  />
                </div>
              </div>

              {/* Quick Stats */}
              <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                <h2 className="mb-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                  Quick Stats
                </h2>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-stone-500 dark:text-stone-400">Assignments</span>
                    <span className="font-medium text-neutral-900 dark:text-neutral-100">
                      {cohort.completedAssignments.length} / {cohort.pendingAssignments.length + cohort.completedAssignments.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-500 dark:text-stone-400">Assessments</span>
                    <span className="font-medium text-neutral-900 dark:text-neutral-100">
                      {cohort.assessments.filter(a => a.passed).length} / {cohort.assessments.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-500 dark:text-stone-400">Avg Score</span>
                    <span className="font-medium text-neutral-900 dark:text-neutral-100">
                      {cohort.enrollment.score}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
        </div>
      )}

      {/* Sessions Tab */}
      {activeTab === "sessions" && (() => {
          const allSessions = [
            ...cohort.upcomingSessions
              .slice()
              .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()),
            ...cohort.recentSessions
              .slice()
              .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime()),
          ];

          return allSessions.length === 0 ? (
            <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
              <Video className="mx-auto h-12 w-12 text-stone-300 dark:text-stone-600" />
              <h3 className="mt-4 text-lg font-medium text-neutral-900 dark:text-neutral-100">
                No sessions scheduled
              </h3>
              <p className="mt-2 text-stone-500 dark:text-stone-400">
                Check back later for upcoming sessions.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
              {allSessions.map((session, idx) => {
                // Derived status: a session past its end time is treated as completed
                // (unless explicitly cancelled), regardless of stored DB status. BT-255.
                const endMs = new Date(session.scheduledAt).getTime() + session.duration * 60 * 1000;
                const isPastEnd = Date.now() >= endMs;
                const isCompleted = session.status === "completed" || (isPastEnd && session.status !== "cancelled");
                const isUpcoming = !isPastEnd && session.status !== "completed" && session.status !== "cancelled";

                return (
                  <div
                    key={session.id}
                    className={`flex items-center justify-between gap-4 px-5 py-4 ${
                      idx > 0 ? "border-t border-stone-100 dark:border-stone-800" : ""
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                        {session.title}
                      </p>
                      {session.description && (
                        <p className="mt-0.5 truncate text-sm text-stone-500 dark:text-stone-400">
                          {session.description}
                        </p>
                      )}
                      <p className="mt-1 text-sm text-stone-400 dark:text-stone-500">
                        {formatDateTime(session.scheduledAt)} · {session.duration} min
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      {isCompleted && (
                        session.attended ? (
                          <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
                            Attended
                          </span>
                        ) : (
                          <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-400">
                            Absent
                          </span>
                        )
                      )}
                      {isCompleted && session.recordingUrl && (
                        <a
                          href={session.recordingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-purple-700"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Watch Recording
                        </a>
                      )}
                      {isCompleted && (
                        submittedFeedbackIds.has(session.id) ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
                            <CheckCircle className="h-3 w-3" />
                            Feedback Given
                          </span>
                        ) : pendingFeedbackIds.has(session.id) ? (
                          <button
                            onClick={() => setFeedbackSession({ id: session.id, title: session.title })}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-600"
                          >
                            <Star className="h-3.5 w-3.5" />
                            Give Feedback
                          </button>
                        ) : null
                      )}
                      {isUpcoming && (
                        <JoinButton
                          meetingLink={session.meetingLink}
                          hasPendingFeedback={isCohortBlocked}
                          isLive={false}
                          size="md"
                          label="Join Session"
                          sessionId={session.id}
                          scheduledAt={session.scheduledAt}
                          durationMinutes={session.duration}
                        />
                      )}
                      {isUpcoming && !session.meetingLink && (
                        <span className="text-xs text-stone-400 dark:text-stone-500">
                          Link pending
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}

      {/* Assignments Tab */}
      {activeTab === "assignments" && (
          <div className="space-y-6">
            {cohort.pendingAssignments.length > 0 && (
              <div>
                <h2 className="mb-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                  Pending
                </h2>
                <div className="space-y-3">
                  {cohort.pendingAssignments.map((assignment) => (
                    <button
                      key={assignment.id}
                      onClick={() => router.push(`/learner/assignments/${assignment.id}`)}
                      className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-white p-4 text-left transition-all hover:border-stone-300 hover:shadow-md dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-700"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-yellow-100 dark:bg-yellow-900/30">
                          <ClipboardList className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
                        </div>
                        <div>
                          <p className="font-medium text-neutral-900 dark:text-neutral-100">
                            {assignment.title}
                          </p>
                          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                            Due {formatDate(assignment.dueDate)} • {assignment.maxScore} points
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-stone-400" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {cohort.completedAssignments.length > 0 && (
              <div>
                <h2 className="mb-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                  Completed
                </h2>
                <div className="space-y-3">
                  {cohort.completedAssignments.map((assignment) => (
                    <button
                      key={assignment.id}
                      onClick={() => router.push(`/learner/assignments/${assignment.id}`)}
                      className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-white p-4 text-left transition-all hover:border-stone-300 hover:shadow-md dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-700"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/30">
                          <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-400" />
                        </div>
                        <div>
                          <p className="font-medium text-neutral-900 dark:text-neutral-100">
                            {assignment.title}
                          </p>
                          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                            {assignment.submission ? (
                              <>Score: {assignment.submission.score}/{assignment.maxScore} points</>
                            ) : (
                              <>Submitted</>
                            )}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-stone-400" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {cohort.pendingAssignments.length === 0 && cohort.completedAssignments.length === 0 && (
              <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
                <ClipboardList className="mx-auto h-12 w-12 text-stone-300 dark:text-stone-600" />
                <h3 className="mt-4 text-lg font-medium text-neutral-900 dark:text-neutral-100">
                  No assignments
                </h3>
                <p className="mt-2 text-stone-500 dark:text-stone-400">
                  There are no assignments for this cohort yet.
                </p>
              </div>
            )}
        </div>
      )}

      {/* Assessments Tab */}
      {activeTab === "assessments" && (
          <div className="space-y-3">
            {cohort.assessments.length > 0 ? (
              cohort.assessments.map((assessment) => (
                <button
                  key={assessment.id}
                  onClick={() => router.push(`/learner/assessments/${assessment.id}`)}
                  className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-white p-4 text-left transition-all hover:border-stone-300 hover:shadow-md dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-700"
                >
                  <div className="flex items-center gap-4">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${
                      assessment.passed
                        ? "bg-green-100 dark:bg-green-900/30"
                        : "bg-stone-100 dark:bg-stone-800"
                    }`}>
                      <FileQuestion className={`h-6 w-6 ${
                        assessment.passed
                          ? "text-green-600 dark:text-green-400"
                          : "text-stone-500 dark:text-stone-400"
                      }`} />
                    </div>
                    <div>
                      <p className="font-medium text-neutral-900 dark:text-neutral-100">
                        {assessment.title}
                      </p>
                      <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                        {assessment.type} • {assessment.duration} min • Pass: {assessment.passingScore}%
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {assessment.bestScore !== null && (
                      <span className={`rounded-full px-3 py-1 text-sm font-medium ${
                        assessment.passed
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                      }`}>
                        {assessment.bestScore}%
                      </span>
                    )}
                    <ChevronRight className="h-5 w-5 text-stone-400" />
                  </div>
                </button>
              ))
            ) : (
              <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
                <FileQuestion className="mx-auto h-12 w-12 text-stone-300 dark:text-stone-600" />
                <h3 className="mt-4 text-lg font-medium text-neutral-900 dark:text-neutral-100">
                  No assessments
                </h3>
                <p className="mt-2 text-stone-500 dark:text-stone-400">
                  There are no assessments for this cohort yet.
                </p>
              </div>
            )}
        </div>
      )}

      {/* Announcements Tab */}
      {activeTab === "announcements" && (
          <div className="space-y-4">
            {cohort.announcements.length > 0 ? (
              cohort.announcements.map((announcement) => (
                <div
                  key={announcement.id}
                  className={`rounded-xl border bg-white p-6 dark:bg-stone-900 ${
                    announcement.isRead
                      ? "border-stone-200 dark:border-stone-800"
                      : "border-blue-200 dark:border-blue-800"
                  }`}
                >
                  <div className="mb-3 flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {announcement.author?.avatarUrl ? (
                        <img
                          src={announcement.author.avatarUrl}
                          alt={announcement.author.name}
                          className="h-10 w-10 rounded-full"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-200 dark:bg-stone-700">
                          <User className="h-5 w-5 text-stone-500" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-neutral-900 dark:text-neutral-100">
                          {announcement.author?.name ?? "Unknown"}
                        </p>
                        <p className="text-sm text-stone-500 dark:text-stone-400">
                          {formatDateTime(announcement.createdAt)}
                        </p>
                      </div>
                    </div>
                    {announcement.priority === "high" && (
                      <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-400">
                        Important
                      </span>
                    )}
                  </div>
                  <h3 className="mb-2 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                    {announcement.title}
                  </h3>
                  <p className="whitespace-pre-wrap text-stone-600 dark:text-stone-400">
                    {announcement.content}
                  </p>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
                <Bell className="mx-auto h-12 w-12 text-stone-300 dark:text-stone-600" />
                <h3 className="mt-4 text-lg font-medium text-neutral-900 dark:text-neutral-100">
                  No announcements
                </h3>
                <p className="mt-2 text-stone-500 dark:text-stone-400">
                  There are no announcements for this cohort yet.
                </p>
            </div>
        )}
      </div>
    )}
      {feedbackSession && (
        <SessionFeedbackModal
          sessionId={feedbackSession.id}
          sessionTitle={feedbackSession.title}
          onClose={() => setFeedbackSession(null)}
          onSubmitted={(sessionId) => {
            setPendingFeedbackIds((prev) => {
              const next = new Set(prev);
              next.delete(sessionId);
              return next;
            });
            setSubmittedFeedbackIds((prev) => new Set([...prev, sessionId]));
            fetchFeedbackStatus();
          }}
        />
      )}

    </div>
  );
}
