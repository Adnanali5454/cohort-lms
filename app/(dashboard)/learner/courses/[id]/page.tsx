"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Users,
  Play,
  FileText,
  ExternalLink,
  CheckCircle2,
  Circle,
  Lock,
  ChevronDown,
  ChevronRight,
  Calendar,
  ClipboardList,
  FileQuestion,
  Video,
  Film,
  Star,
  CheckCircle,
} from "lucide-react";
import { ContentViewer } from "@/app/components/learner/ContentViewer";
import { SessionFeedbackModal } from "@/app/components/learner/SessionFeedbackModal";
import { JoinButton } from "@/app/components/learner/JoinButton";

interface Content {
  id: string;
  title: string;
  type: "video" | "pdf" | "link";
  url: string | null;
  duration: string | null;
  order: number;
  isCompleted: boolean;
  progress: number;
  lastPosition: number | null;
}

interface Module {
  id: string;
  title: string;
  description: string | null;
  order: number;
  duration: string | null;
  isCompleted: boolean;
  completedContentCount: number;
  totalContentCount: number;
  contents: Content[];
}

interface Assignment {
  id: string;
  title: string;
  description: string | null;
  dueDate: string;
  maxScore: number;
  submissionType: string;
  status: string;
  submission: {
    id: string;
    submittedAt: string;
    status: string;
    score: number | null;
    feedback: string | null;
    fileUrl: string | null;
  } | null;
}

interface Assessment {
  id: string;
  title: string;
  description: string | null;
  type: string;
  duration: number;
  passingScore: number;
  maxAttempts: number;
  questionCount: number;
  attemptsUsed: number;
  canAttempt: boolean;
  lastAttempt: {
    id: string;
    status: string;
    score: number | null;
    percentage: number | null;
    passed: boolean | null;
    submittedAt: string | null;
  } | null;
}

interface Session {
  id: string;
  title: string;
  description: string | null;
  scheduledAt: string;
  duration: number;
  status: string;
  meetingLink: string | null;
  recordingUrl: string | null;
}

interface RecordedSession {
  id: string;
  title: string;
  description: string | null;
  videoUrl: string | null;
  duration: string | null;
  createdAt: string;
  uploadedBy: { id: string; name: string };
  course: { id: string; title: string };
}

interface CourseData {
  course: {
    id: string;
    title: string;
    description: string | null;
    duration: string;
    type: string;
    thumbnailUrl: string | null;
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
      email: string;
      avatarUrl: string | null;
    } | null;
  };
  enrollment: {
    id: string;
    progress: number;
    score: number;
    status: string;
    enrolledAt: string;
    completedAt: string | null;
  };
  modules: Module[];
  assignments: Assignment[];
  assessments: Assessment[];
  sessions: Session[];
}

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.id as string;
  const [data, setData] = useState<CourseData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "modules" | "assignments" | "assessments" | "sessions">("overview");
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [viewingContent, setViewingContent] = useState<Content | null>(null);
  const [recordings, setRecordings] = useState<RecordedSession[]>([]);
  const [recordingsLoading, setRecordingsLoading] = useState(false);
  const [recordingsFetched, setRecordingsFetched] = useState(false);
  const [viewingRecording, setViewingRecording] = useState<RecordedSession | null>(null);
  const [pendingFeedbackIds, setPendingFeedbackIds] = useState<Set<string>>(new Set());
  const [submittedFeedbackIds, setSubmittedFeedbackIds] = useState<Set<string>>(new Set());
  // Cohorts whose latest completed session still needs feedback (BT-289).
  const [blockingCohortIds, setBlockingCohortIds] = useState<Set<string>>(new Set());
  const [feedbackSession, setFeedbackSession] = useState<{ id: string; title: string } | null>(null);

  const fetchFeedbackStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/learner/feedback-status");
      if (res.ok) {
        const fd = await res.json();
        setPendingFeedbackIds(new Set(fd.pendingSessionIds ?? []));
        setSubmittedFeedbackIds(new Set(fd.submittedSessionIds ?? []));
        setBlockingCohortIds(new Set(fd.blockingCohortIds ?? []));
      }
    } catch (err) {
      console.error("Failed to fetch feedback status:", err);
    }
  }, []);

  useEffect(() => {
    fetchFeedbackStatus();
  }, [fetchFeedbackStatus]);

  useEffect(() => {
    async function fetchCourse() {
      try {
        const res = await fetch(`/api/learner/courses/${courseId}`);
        if (res.ok) {
          const courseData = await res.json();
          setData(courseData);
          // Auto-expand first incomplete module
          const firstIncomplete = courseData.modules.find((m: Module) => !m.isCompleted);
          if (firstIncomplete) {
            setExpandedModules(new Set([firstIncomplete.id]));
          }
        }
      } catch (error) {
        console.error("Failed to fetch course:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchCourse();
  }, [courseId]);

  const toggleModule = (moduleId: string) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(moduleId)) {
        next.delete(moduleId);
      } else {
        next.add(moduleId);
      }
      return next;
    });
  };

  const handleContentClick = async (content: Content) => {
    // For external links, open in new tab
    if (content.type === "link" && content.url) {
      window.open(content.url, "_blank");
      // Mark as viewed
      await markContentComplete(content.id);
    } else if (content.url) {
      // For video, PDF, and other file types, open in viewer
      setViewingContent(content);
    }
  };

  const markContentComplete = async (contentId: string) => {
    try {
      await fetch("/api/learner/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentId,
          isCompleted: true,
        }),
      });
      // Refresh course data to update progress
      const res = await fetch(`/api/learner/courses/${courseId}`);
      if (res.ok) {
        const courseData = await res.json();
        setData(courseData);
      }
    } catch (error) {
      console.error("Failed to update progress:", error);
    }
  };

  const handleCloseViewer = () => {
    setViewingContent(null);
  };

  const fetchRecordings = async (cohortId: string) => {
    if (recordingsFetched) return;
    setRecordingsLoading(true);
    try {
      const res = await fetch(`/api/learner/cohorts/${cohortId}/recorded-sessions`);
      if (res.ok) {
        const resData = await res.json();
        setRecordings(resData.data || []);
        setRecordingsFetched(true);
      }
    } catch (error) {
      console.error("Failed to fetch recordings:", error);
    } finally {
      setRecordingsLoading(false);
    }
  };

  const getContentIcon = (type: string, isCompleted: boolean) => {
    if (isCompleted) {
      return <CheckCircle2 className="h-4 w-4 text-green-500" />;
    }
    switch (type) {
      case "video":
        return <Play className="h-4 w-4 text-stone-500" />;
      case "pdf":
        return <FileText className="h-4 w-4 text-stone-500" />;
      case "link":
        return <ExternalLink className="h-4 w-4 text-stone-500" />;
      default:
        return <Circle className="h-4 w-4 text-stone-500" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-neutral-900" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-stone-500">Course not found</p>
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "modules", label: "Modules", count: data.modules.length },
    { id: "assignments", label: "Assignments", count: data.assignments.length },
    { id: "assessments", label: "Assessments", count: data.assessments.length },
    { id: "sessions", label: "Sessions", count: data.sessions.length },
  ];

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <button
        onClick={() => router.push("/learner/courses")}
        className="flex items-center gap-2 text-sm text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-300"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Courses
      </button>

      {/* Course Header */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex flex-col gap-6 md:flex-row">
            {/* Thumbnail */}
            <div className="aspect-video w-full overflow-hidden rounded-lg bg-stone-100 dark:bg-stone-800 md:w-64">
              {data.course.thumbnailUrl ? (
                <img
                  src={data.course.thumbnailUrl}
                  alt={data.course.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <BookOpen className="h-12 w-12 text-stone-300 dark:text-stone-600" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1">
              <div className="mb-2 flex items-center gap-2">
                <span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                  {data.cohort.status}
                </span>
                <span className="text-sm text-stone-500 dark:text-stone-400">
                  {data.cohort.name}
                </span>
              </div>

              <h1 className="mb-2 text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                {data.course.title}
              </h1>

              <p className="mb-4 text-stone-500 dark:text-stone-400">
                {data.course.description || "No description available"}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-sm text-stone-500 dark:text-stone-400">
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {data.course.duration}
                </span>
                <span className="flex items-center gap-1">
                  <BookOpen className="h-4 w-4" />
                  {data.modules.length} modules
                </span>
                {data.cohort.mentor && (
                  <span className="flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    {data.cohort.mentor.name}
                  </span>
                )}
              </div>

              {/* Progress Bar */}
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-sm">
                  <span className="text-stone-500 dark:text-stone-400">Progress</span>
                  <span className="font-medium text-neutral-900 dark:text-neutral-100">
                    {data.enrollment.progress}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                  <div
                    className="h-full rounded-full bg-neutral-900 transition-all dark:bg-neutral-100"
                    style={{ width: `${data.enrollment.progress}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex gap-2 overflow-x-auto border-b border-stone-200 dark:border-stone-800">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as typeof activeTab);
                if (tab.id === "sessions" && data?.cohort?.id) {
                  fetchRecordings(data.cohort.id);
                }
              }}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? "border-neutral-900 text-neutral-900 dark:border-neutral-100 dark:text-neutral-100"
                  : "border-transparent text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-300"
              }`}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs dark:bg-stone-800">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === "overview" && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              {/* Quick Stats */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                  <p className="text-sm text-stone-500 dark:text-stone-400">Assignments</p>
                  <p className="mt-1 text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                    {data.assignments.filter((a) => a.status === "graded").length}/{data.assignments.length}
                  </p>
                </div>
                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                  <p className="text-sm text-stone-500 dark:text-stone-400">Assessments</p>
                  <p className="mt-1 text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                    {data.assessments.filter((a) => a.lastAttempt?.passed).length}/{data.assessments.length}
                  </p>
                </div>
                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                  <p className="text-sm text-stone-500 dark:text-stone-400">Sessions</p>
                  <p className="mt-1 text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                    {data.sessions.filter((s) => s.status === "completed").length}/{data.sessions.length}
                  </p>
                </div>
              </div>

              {/* Continue Learning */}
              <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                <h2 className="mb-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                  Continue Learning
                </h2>
                {data.modules.map((module) => {
                  if (module.isCompleted) return null;
                  const nextContent = module.contents.find((c) => !c.isCompleted);
                  if (!nextContent) return null;

                  return (
                    <button
                      key={module.id}
                      onClick={() => handleContentClick(nextContent)}
                      className="flex w-full items-center gap-4 rounded-lg border border-stone-200 p-4 text-left transition-colors hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-stone-100 dark:bg-stone-800">
                        <Play className="h-6 w-6 text-stone-500" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-neutral-900 dark:text-neutral-100">
                          {nextContent.title}
                        </p>
                        <p className="text-sm text-stone-500 dark:text-stone-400">
                          {module.title} • {nextContent.duration || "Unknown duration"}
                        </p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-stone-400" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Mentor Card */}
              {data.cohort.mentor && (
                <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                  <h3 className="mb-4 font-semibold text-neutral-900 dark:text-neutral-100">
                    Your Mentor
                  </h3>
                  <div className="flex items-center gap-3">
                    {data.cohort.mentor.avatarUrl ? (
                      <img
                        src={data.cohort.mentor.avatarUrl}
                        alt={data.cohort.mentor.name}
                        className="h-12 w-12 rounded-full"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-stone-200 dark:bg-stone-700">
                        <Users className="h-6 w-6 text-stone-500" />
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-neutral-900 dark:text-neutral-100">
                        {data.cohort.mentor.name}
                      </p>
                      <p className="text-sm text-stone-500 dark:text-stone-400">
                        {data.cohort.mentor.email}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Cohort Info */}
              <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                <h3 className="mb-4 font-semibold text-neutral-900 dark:text-neutral-100">
                  Cohort Details
                </h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-stone-500 dark:text-stone-400">Start Date</span>
                    <span className="text-neutral-900 dark:text-neutral-100">
                      {new Date(data.cohort.startDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500 dark:text-stone-400">End Date</span>
                    <span className="text-neutral-900 dark:text-neutral-100">
                      {new Date(data.cohort.endDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500 dark:text-stone-400">Enrolled</span>
                    <span className="text-neutral-900 dark:text-neutral-100">
                      {new Date(data.enrollment.enrolledAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "modules" && (
          <div className="space-y-4">
            {data.modules.map((module) => (
              <div
                key={module.id}
                className="rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900"
              >
                <button
                  onClick={() => toggleModule(module.id)}
                  className="flex w-full items-center justify-between p-4 text-left"
                >
                  <div className="flex items-center gap-3">
                    {module.isCompleted ? (
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    ) : (
                      <Circle className="h-5 w-5 text-stone-400" />
                    )}
                    <div>
                      <p className="font-medium text-neutral-900 dark:text-neutral-100">
                        {module.title}
                      </p>
                      <p className="text-sm text-stone-500 dark:text-stone-400">
                        {module.completedContentCount}/{module.totalContentCount} completed
                      </p>
                    </div>
                  </div>
                  {expandedModules.has(module.id) ? (
                    <ChevronDown className="h-5 w-5 text-stone-400" />
                  ) : (
                    <ChevronRight className="h-5 w-5 text-stone-400" />
                  )}
                </button>

                {expandedModules.has(module.id) && (
                  <div className="border-t border-stone-200 dark:border-stone-800">
                    {module.contents.map((content) => (
                      <button
                        key={content.id}
                        onClick={() => handleContentClick(content)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-stone-50 dark:hover:bg-stone-800/50"
                      >
                        {getContentIcon(content.type, content.isCompleted)}
                        <div className="flex-1">
                          <p
                            className={`text-sm ${
                              content.isCompleted
                                ? "text-stone-500 line-through dark:text-stone-400"
                                : "text-neutral-900 dark:text-neutral-100"
                            }`}
                          >
                            {content.title}
                          </p>
                        </div>
                        {content.duration && (
                          <span className="text-xs text-stone-400">{content.duration}</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {activeTab === "assignments" && (
          <div className="space-y-4">
            {data.assignments.map((assignment) => (
              <button
                key={assignment.id}
                onClick={() => router.push(`/learner/assignments/${assignment.id}`)}
                className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-white p-4 text-left transition-colors hover:border-stone-300 dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-700"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-stone-100 dark:bg-stone-800">
                    <ClipboardList className="h-5 w-5 text-stone-500" />
                  </div>
                  <div>
                    <p className="font-medium text-neutral-900 dark:text-neutral-100">
                      {assignment.title}
                    </p>
                    <p className="text-sm text-stone-500 dark:text-stone-400">
                      Due: {new Date(assignment.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${
                      assignment.status === "graded"
                        ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                        : assignment.status === "submitted"
                        ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                        : assignment.status === "overdue"
                        ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                        : "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-400"
                    }`}
                  >
                    {assignment.status}
                  </span>
                  {assignment.submission && assignment.submission.score !== null && (
                    <span className="font-medium text-neutral-900 dark:text-neutral-100">
                      {assignment.submission.score}/{assignment.maxScore}
                    </span>
                  )}
                  <ChevronRight className="h-5 w-5 text-stone-400" />
                </div>
              </button>
            ))}

            {data.assignments.length === 0 && (
              <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
                <ClipboardList className="mx-auto h-12 w-12 text-stone-300 dark:text-stone-600" />
                <h3 className="mt-4 text-lg font-medium text-neutral-900 dark:text-neutral-100">
                  No assignments yet
                </h3>
                <p className="mt-2 text-stone-500 dark:text-stone-400">
                  Assignments will appear here when assigned.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === "assessments" && (
          <div className="space-y-4">
            {data.assessments.map((assessment) => (
              <button
                key={assessment.id}
                onClick={() => router.push(`/learner/assessments/${assessment.id}`)}
                className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-white p-4 text-left transition-colors hover:border-stone-300 dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-700"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-stone-100 dark:bg-stone-800">
                    <FileQuestion className="h-5 w-5 text-stone-500" />
                  </div>
                  <div>
                    <p className="font-medium text-neutral-900 dark:text-neutral-100">
                      {assessment.title}
                    </p>
                    <p className="text-sm text-stone-500 dark:text-stone-400">
                      {assessment.questionCount} questions • {assessment.duration} min
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {assessment.lastAttempt ? (
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-medium ${
                        assessment.lastAttempt.passed
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                      }`}
                    >
                      {assessment.lastAttempt.percentage}%
                    </span>
                  ) : (
                    <span className="rounded-full bg-stone-100 px-2 py-1 text-xs font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-400">
                      Not attempted
                    </span>
                  )}
                  <span className="text-xs text-stone-500 dark:text-stone-400">
                    {assessment.attemptsUsed}/{assessment.maxAttempts} attempts
                  </span>
                  <ChevronRight className="h-5 w-5 text-stone-400" />
                </div>
              </button>
            ))}

            {data.assessments.length === 0 && (
              <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
                <FileQuestion className="mx-auto h-12 w-12 text-stone-300 dark:text-stone-600" />
                <h3 className="mt-4 text-lg font-medium text-neutral-900 dark:text-neutral-100">
                  No assessments yet
                </h3>
                <p className="mt-2 text-stone-500 dark:text-stone-400">
                  Assessments will appear here when available.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === "sessions" && (
          <div className="space-y-4">
            {data.sessions.map((session) => {
              // Derived status — past end time auto-completes the session (BT-255)
              const endMs = new Date(session.scheduledAt).getTime() + session.duration * 60 * 1000;
              const isPastEnd = Date.now() >= endMs;
              const derivedStatus =
                session.status === "cancelled"
                  ? "cancelled"
                  : session.status === "completed" || isPastEnd
                  ? "completed"
                  : session.status;
              return (
              <div
                key={session.id}
                className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-stone-100 dark:bg-stone-800">
                      <Video className="h-5 w-5 text-stone-500" />
                    </div>
                    <div>
                      <p className="font-medium text-neutral-900 dark:text-neutral-100">
                        {session.title}
                      </p>
                      <p className="text-sm text-stone-500 dark:text-stone-400">
                        {new Date(session.scheduledAt).toLocaleString()} • {session.duration} min
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-medium ${
                        derivedStatus === "completed"
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : derivedStatus === "in_progress"
                          ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                          : "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-400"
                      }`}
                    >
                      {derivedStatus}
                    </span>
                    {derivedStatus === "scheduled" && (
                      <JoinButton
                        meetingLink={session.meetingLink}
                        hasPendingFeedback={blockingCohortIds.has(data.cohort.id)}
                        isLive={false}
                        size="sm"
                        sessionId={session.id}
                        scheduledAt={session.scheduledAt}
                        durationMinutes={session.duration}
                      />
                    )}
                    {derivedStatus === "completed" && (
                      submittedFeedbackIds.has(session.id) ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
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
                    {derivedStatus === "completed" && session.recordingUrl && (
                      <a
                        href={session.recordingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                      >
                        Recording
                      </a>
                    )}
                  </div>
                </div>
              </div>
              );
            })}

          {data.sessions.length === 0 && (
            <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
              <Video className="mx-auto h-12 w-12 text-stone-300 dark:text-stone-600" />
              <h3 className="mt-4 text-lg font-medium text-neutral-900 dark:text-neutral-100">
                No sessions scheduled
              </h3>
              <p className="mt-2 text-stone-500 dark:text-stone-400">
                Live sessions will appear here when scheduled.
              </p>
            </div>
          )}

          {/* Recorded Sessions sub-section */}
          <div className="mt-8">
            <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-neutral-900 dark:text-neutral-100">
              <Film className="h-5 w-5 text-purple-500" />
              Recorded Sessions
            </h3>

            {recordingsLoading ? (
              <div className="flex h-24 items-center justify-center">
                <div className="h-6 w-6 animate-spin rounded-full border-4 border-stone-200 border-t-stone-600" />
              </div>
            ) : recordings.length === 0 ? (
              <div className="rounded-xl border border-stone-200 bg-white p-8 text-center dark:border-stone-800 dark:bg-stone-900">
                <Film className="mx-auto h-10 w-10 text-stone-300 dark:text-stone-600" />
                <p className="mt-3 text-sm text-stone-500 dark:text-stone-400">
                  No recorded sessions available yet.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {recordings.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/30">
                          <Film className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                            {rec.title}
                          </p>
                          <p className="text-sm text-stone-500 dark:text-stone-400">
                            {rec.uploadedBy.name}
                            {rec.duration ? ` • ${rec.duration}` : ""}
                            {" • "}
                            {new Date(rec.createdAt).toLocaleDateString()}
                          </p>
                          {rec.description && (
                            <p className="mt-1 text-xs text-stone-400 dark:text-stone-500 line-clamp-2">
                              {rec.description}
                            </p>
                          )}
                        </div>
                      </div>
                      {rec.videoUrl ? (
                        <button
                          onClick={() => setViewingRecording(rec)}
                          className="shrink-0 flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-purple-700"
                        >
                          <Play className="h-4 w-4" />
                          Watch
                        </button>
                      ) : (
                        <span className="shrink-0 rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-500 dark:bg-stone-800">
                          Not available
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recorded Session Viewer */}
      {viewingRecording && viewingRecording.videoUrl && (
        <ContentViewer
          content={{
            id: viewingRecording.id,
            title: viewingRecording.title,
            type: "video",
            url: viewingRecording.videoUrl,
          }}
          onClose={() => setViewingRecording(null)}
          canDownload={false}
        />
      )}

      {/* Content Viewer Modal */}
      {viewingContent && viewingContent.url && (
        <ContentViewer
          content={{
            id: viewingContent.id,
            title: viewingContent.title,
            type: viewingContent.type,
            url: viewingContent.url,
          }}
          onClose={handleCloseViewer}
          onComplete={() => markContentComplete(viewingContent.id)}
          canDownload={false}
        />
      )}

      {/* Session Feedback Modal */}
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
