"use client";

import {
  Play,
  FileText,
  ExternalLink,
  Clock,
  Video,
  CheckCircle2,
  Circle,
  Lock,
  ChevronDown,
  ChevronRight,
  Calendar,
  ClipboardList,
  Award,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import type { LearnerExperienceProps, Module } from "./types";

// =============================================================================
// Sub-components
// =============================================================================

function ProgressRing({
  percentage,
  size = 120,
}: {
  percentage: number;
  size?: number;
}) {
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg className="rotate-[-90deg]" width={size} height={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-stone-200 dark:text-stone-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="text-neutral-900 transition-all duration-500 dark:text-neutral-100"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
          {percentage}%
        </span>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  trend,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  trend?: string;
}) {
  return (
    <div className="rounded-lg border border-stone-200 bg-stone-50 p-4 dark:border-stone-700 dark:bg-stone-800">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-stone-500 dark:text-stone-400">{label}</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
            {value}
          </p>
          {trend && (
            <p className="mt-1 flex items-center gap-1 text-xs text-stone-500 dark:text-stone-400">
              <TrendingUp className="h-3 w-3" />
              {trend}
            </p>
          )}
        </div>
        <div className="rounded-lg bg-stone-100 p-2 dark:bg-stone-700">
          <Icon className="h-5 w-5 text-stone-600 dark:text-stone-400" />
        </div>
      </div>
    </div>
  );
}

function ModuleAccordion({
  module,
  onViewContent,
}: {
  module: Module;
  onViewContent?: (contentId: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(!module.isCompleted);

  const getContentIcon = (
    type: string,
    isCompleted: boolean,
    isLocked?: boolean
  ) => {
    if (isLocked) return <Lock className="h-4 w-4 text-stone-400" />;
    if (isCompleted)
      return (
        <CheckCircle2 className="h-4 w-4 text-neutral-900 dark:text-neutral-100" />
      );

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

  return (
    <div className="rounded-lg border border-stone-200 dark:border-stone-800">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-stone-50 dark:hover:bg-stone-800/50"
      >
        <div className="flex items-center gap-3">
          {module.isCompleted ? (
            <CheckCircle2 className="h-5 w-5 text-neutral-900 dark:text-neutral-100" />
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
        {isOpen ? (
          <ChevronDown className="h-5 w-5 text-stone-400" />
        ) : (
          <ChevronRight className="h-5 w-5 text-stone-400" />
        )}
      </button>

      {isOpen && (
        <div className="border-t border-stone-200 dark:border-stone-800">
          {module.contents.map((content) => (
            <button
              key={content.id}
              onClick={() => !content.isLocked && onViewContent?.(content.id)}
              disabled={content.isLocked}
              className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                content.isLocked
                  ? "cursor-not-allowed opacity-50"
                  : "hover:bg-stone-50 dark:hover:bg-stone-800/50"
              }`}
            >
              {getContentIcon(content.type, content.isCompleted, content.isLocked)}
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
  );
}

// =============================================================================
// Main Component
// =============================================================================

export function LearnerDashboard({
  currentUser,
  course,
  cohort,
  progress,
  modules,
  upcomingSession,
  pendingAssignments,
  pendingAssessments,
  announcements,
  certificate,
  onViewContent,
  onJoinSession,
  onSubmitAssignment,
  onStartAssessment,
  onDownloadCertificate,
  onMarkAnnouncementRead,
}: LearnerExperienceProps) {
  const unreadAnnouncements = announcements.filter((a) => !a.isRead);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const getDaysUntil = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diff = Math.ceil(
      (date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diff < 0) return "Overdue";
    if (diff === 0) return "Today";
    if (diff === 1) return "Tomorrow";
    return `${diff} days`;
  };

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            Welcome back, {currentUser.name.split(" ")[0]}
          </h1>
          <p className="mt-1 text-stone-500 dark:text-stone-400">
            {course.title} &middot; {cohort.name}
          </p>
        </div>

        {/* Main Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Column - Main Content */}
          <div className="space-y-6 lg:col-span-2">
            {/* Progress Overview */}
            <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
              <h2 className="mb-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                Your Progress
              </h2>
              <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
                <ProgressRing percentage={progress.completionPercentage} />
                <div className="grid flex-1 grid-cols-2 gap-4">
                  <StatCard
                    label="Attendance"
                    value={`${progress.attendancePercentage}%`}
                    icon={Video}
                  />
                  <StatCard
                    label="Assignments"
                    value={`${progress.assignmentsCompleted}/${progress.assignmentsTotal}`}
                    icon={ClipboardList}
                  />
                  <StatCard
                    label="Assessment Avg"
                    value={`${progress.assessmentAverage}%`}
                    icon={Award}
                  />
                  <StatCard
                    label="Last Active"
                    value={new Date(progress.lastActivityDate).toLocaleDateString(
                      "en-US",
                      {
                        month: "short",
                        day: "numeric",
                      }
                    )}
                    icon={Clock}
                  />
                </div>
              </div>
            </div>

            {/* Course Modules */}
            <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
              <h2 className="mb-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                Course Content
              </h2>
              <div className="space-y-3">
                {modules.map((module) => (
                  <ModuleAccordion
                    key={module.id}
                    module={module}
                    onViewContent={onViewContent}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            {/* Upcoming Session */}
            {upcomingSession && (
              <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-semibold text-neutral-900 dark:text-neutral-100">
                    Upcoming Session
                  </h2>
                  <Calendar className="h-5 w-5 text-stone-400" />
                </div>
                <div className="mb-4">
                  <p className="font-medium text-neutral-900 dark:text-neutral-100">
                    {upcomingSession.title}
                  </p>
                  <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                    {formatDate(upcomingSession.scheduledAt)}
                  </p>
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    with {upcomingSession.mentorName}
                  </p>
                </div>
                <button
                  onClick={() => onJoinSession?.(upcomingSession.id)}
                  className="w-full rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
                >
                  Join Session
                </button>
              </div>
            )}

            {/* Pending Tasks */}
            <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
              <h2 className="mb-4 font-semibold text-neutral-900 dark:text-neutral-100">
                Pending Tasks
              </h2>
              <div className="space-y-3">
                {pendingAssignments.map((assignment) => (
                  <div
                    key={assignment.id}
                    className="flex items-start justify-between rounded-lg border border-stone-100 p-3 dark:border-stone-800"
                  >
                    <div className="flex-1">
                      <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                        {assignment.title}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        Due: {getDaysUntil(assignment.dueDate)}
                      </p>
                    </div>
                    <button
                      onClick={() => onSubmitAssignment?.(assignment.id)}
                      className="rounded-md bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
                    >
                      Submit
                    </button>
                  </div>
                ))}
                {pendingAssessments.map((assessment) => (
                  <div
                    key={assessment.id}
                    className="flex items-start justify-between rounded-lg border border-stone-100 p-3 dark:border-stone-800"
                  >
                    <div className="flex-1">
                      <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                        {assessment.title}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        {assessment.questionCount} questions &middot;{" "}
                        {assessment.duration}
                      </p>
                    </div>
                    <button
                      onClick={() => onStartAssessment?.(assessment.id)}
                      className="rounded-md bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
                    >
                      Start
                    </button>
                  </div>
                ))}
                {pendingAssignments.length === 0 &&
                  pendingAssessments.length === 0 && (
                    <p className="text-center text-sm text-stone-500 dark:text-stone-400">
                      No pending tasks
                    </p>
                  )}
              </div>
            </div>

            {/* Announcements */}
            <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold text-neutral-900 dark:text-neutral-100">
                  Announcements
                </h2>
                {unreadAnnouncements.length > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-neutral-900 px-1.5 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-900">
                    {unreadAnnouncements.length}
                  </span>
                )}
              </div>
              <div className="space-y-3">
                {announcements.slice(0, 3).map((announcement) => (
                  <button
                    key={announcement.id}
                    onClick={() => onMarkAnnouncementRead?.(announcement.id)}
                    className={`w-full rounded-lg p-3 text-left transition-colors ${
                      announcement.isRead
                        ? "bg-stone-50 dark:bg-stone-800/50"
                        : "border border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-800"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {!announcement.isRead && (
                        <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-neutral-900 dark:bg-neutral-100" />
                      )}
                      <div className="flex-1">
                        <p
                          className={`text-sm ${
                            announcement.isRead
                              ? "text-stone-600 dark:text-stone-400"
                              : "font-medium text-neutral-900 dark:text-neutral-100"
                          }`}
                        >
                          {announcement.title}
                        </p>
                        <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-500">
                          {formatDate(announcement.createdAt)}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Certificate */}
            {certificate && (
              <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
                <div className="mb-4 flex items-center gap-3">
                  <div className="rounded-full bg-neutral-900 p-2 dark:bg-neutral-100">
                    <Award className="h-5 w-5 text-white dark:text-neutral-900" />
                  </div>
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
                  onClick={() => onDownloadCertificate?.(certificate.id)}
                  className="w-full rounded-lg border border-neutral-900 px-4 py-2 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-900 hover:text-white dark:border-neutral-100 dark:text-neutral-100 dark:hover:bg-neutral-100 dark:hover:text-neutral-900"
                >
                  Download Certificate
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
