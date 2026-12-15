"use client";

import {
  Users,
  Calendar,
  ClipboardList,
  ChevronRight,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Video,
  ExternalLink,
} from "lucide-react";
import { useState } from "react";
import type {
  MentorDashboardProps,
  CohortSummary,
  Learner,
  Session,
  Submission,
} from "./types";

// =============================================================================
// Sub-components
// =============================================================================

function CohortCard({
  cohort,
  onSelect,
}: {
  cohort: CohortSummary;
  onSelect?: () => void;
}) {
  const statusColors = {
    active:
      "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900",
    upcoming:
      "bg-stone-200 text-stone-700 dark:bg-stone-700 dark:text-stone-300",
    completed:
      "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400",
    archived:
      "bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-500",
  };

  return (
    <button
      onClick={onSelect}
      className="w-full rounded-xl border border-stone-200 bg-white p-5 text-left transition-all hover:border-stone-300 hover:shadow-sm dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-700"
    >
      <div className="mb-3 flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">
            {cohort.name}
          </h3>
          <p className="mt-0.5 text-sm text-stone-500 dark:text-stone-400">
            {cohort.courseName}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusColors[cohort.status]}`}
        >
          {cohort.status}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div>
          <p className="text-xs text-stone-500 dark:text-stone-400">Learners</p>
          <p className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            {cohort.learnerCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-stone-500 dark:text-stone-400">Progress</p>
          <p className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            {cohort.averageProgress}%
          </p>
        </div>
        <div>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Attendance
          </p>
          <p className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            {cohort.averageAttendance}%
          </p>
        </div>
        <div>
          <p className="text-xs text-stone-500 dark:text-stone-400">Pending</p>
          <p className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            {cohort.pendingSubmissions}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-stone-500 dark:text-stone-400">
        <span>
          {new Date(cohort.startDate).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          })}{" "}
          -{" "}
          {new Date(cohort.endDate).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          })}
        </span>
        <ChevronRight className="h-4 w-4" />
      </div>
    </button>
  );
}

function LearnerRow({
  learner,
  onView,
}: {
  learner: Learner;
  onView?: () => void;
}) {
  const statusConfig = {
    ahead: {
      icon: TrendingUp,
      color: "text-neutral-900 dark:text-neutral-100",
      bg: "bg-neutral-100 dark:bg-neutral-800",
      label: "Ahead",
    },
    on_track: {
      icon: CheckCircle2,
      color: "text-stone-600 dark:text-stone-400",
      bg: "bg-stone-100 dark:bg-stone-800",
      label: "On Track",
    },
    at_risk: {
      icon: AlertTriangle,
      color: "text-red-600 dark:text-red-400",
      bg: "bg-red-50 dark:bg-red-900/20",
      label: "At Risk",
    },
  };

  const config = statusConfig[learner.status];
  const StatusIcon = config.icon;

  const initials = learner.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  return (
    <button
      onClick={onView}
      className="flex w-full items-center gap-4 rounded-lg px-4 py-3 text-left transition-colors hover:bg-stone-50 dark:hover:bg-stone-800/50"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-200 text-sm font-medium text-stone-600 dark:bg-stone-700 dark:text-stone-300">
        {initials}
      </div>
      <div className="flex-1">
        <p className="font-medium text-neutral-900 dark:text-neutral-100">
          {learner.name}
        </p>
        <p className="text-sm text-stone-500 dark:text-stone-400">
          {learner.email}
        </p>
      </div>
      <div className="text-right">
        <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
          {learner.progress}%
        </p>
        <p className="text-xs text-stone-500 dark:text-stone-400">progress</p>
      </div>
      <div className="text-right">
        <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
          {learner.attendance}%
        </p>
        <p className="text-xs text-stone-500 dark:text-stone-400">attendance</p>
      </div>
      <div
        className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 ${config.bg}`}
      >
        <StatusIcon className={`h-3.5 w-3.5 ${config.color}`} />
        <span className={`text-xs font-medium ${config.color}`}>
          {config.label}
        </span>
      </div>
    </button>
  );
}

function SessionCard({
  session,
  onStart,
  onEdit,
}: {
  session: Session;
  onStart?: () => void;
  onEdit?: () => void;
}) {
  const isUpcoming = session.status === "scheduled";
  const isPast = session.status === "completed";

  return (
    <div className="flex items-center justify-between rounded-lg border border-stone-200 p-4 dark:border-stone-800">
      <div className="flex items-center gap-4">
        <div
          className={`rounded-lg p-2 ${
            isUpcoming
              ? "bg-neutral-900 dark:bg-neutral-100"
              : "bg-stone-100 dark:bg-stone-800"
          }`}
        >
          <Video
            className={`h-5 w-5 ${
              isUpcoming
                ? "text-white dark:text-neutral-900"
                : "text-stone-500 dark:text-stone-400"
            }`}
          />
        </div>
        <div>
          <p className="font-medium text-neutral-900 dark:text-neutral-100">
            {session.title}
          </p>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            {new Date(session.scheduledAt).toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
            {session.duration && ` · ${session.duration}`}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {isPast && session.attendeeCount !== null && (
          <span className="text-sm text-stone-500 dark:text-stone-400">
            {session.attendeeCount} attended
          </span>
        )}
        {isUpcoming && session.meetingLink && (
          <button
            onClick={onStart}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            Start
          </button>
        )}
        {isUpcoming && !session.meetingLink && (
          <button
            onClick={onEdit}
            className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-800"
          >
            Add Link
          </button>
        )}
      </div>
    </div>
  );
}

function SubmissionCard({
  submission,
  onGrade,
}: {
  submission: Submission;
  onGrade?: () => void;
}) {
  return (
    <div className="rounded-lg border border-stone-200 p-4 dark:border-stone-800">
      <div className="mb-3 flex items-start justify-between">
        <div>
          <p className="font-medium text-neutral-900 dark:text-neutral-100">
            {submission.assignmentTitle}
          </p>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            by {submission.learnerName}
          </p>
        </div>
        <span className="text-xs text-stone-500 dark:text-stone-400">
          {new Date(submission.submittedAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          })}
        </span>
      </div>
      {submission.submissionUrl && (
        <a
          href={submission.submissionUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mb-3 flex items-center gap-2 text-sm text-stone-600 hover:text-neutral-900 dark:text-stone-400 dark:hover:text-neutral-100"
        >
          <ExternalLink className="h-4 w-4" />
          View Submission
        </a>
      )}
      {submission.status === "pending_review" ? (
        <button
          onClick={onGrade}
          className="w-full rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          Grade Submission
        </button>
      ) : (
        <div className="flex items-center justify-between rounded-lg bg-stone-50 px-3 py-2 dark:bg-stone-800">
          <span className="text-sm text-stone-500 dark:text-stone-400">
            Graded
          </span>
          <span className="font-medium text-neutral-900 dark:text-neutral-100">
            {submission.score}/100
          </span>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Main Component
// =============================================================================

export function MentorDashboard({
  cohorts,
  selectedCohort,
  learners,
  sessions,
  submissions,
  announcements,
  analytics,
  onSelectCohort,
  onViewLearner,
  onScheduleSession,
  onEditSession,
  onStartSession,
  onGradeSubmission,
  onCreateAnnouncement,
}: MentorDashboardProps) {
  const [activeTab, setActiveTab] = useState<
    "learners" | "sessions" | "assignments" | "announcements"
  >("learners");

  const activeCohorts = cohorts.filter((c) => c.status === "active");
  const pendingSubmissions = submissions.filter(
    (s) => s.status === "pending_review"
  );
  const upcomingSessions = sessions.filter((s) => s.status === "scheduled");

  // If no cohort selected, show cohort list
  if (!selectedCohort) {
    return (
      <div className="min-h-screen bg-stone-50 dark:bg-stone-950">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
              Mentor Dashboard
            </h1>
            <p className="mt-1 text-stone-500 dark:text-stone-400">
              Manage your assigned cohorts
            </p>
          </div>

          {/* Quick Stats */}
          <div className="mb-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-stone-100 p-2 dark:bg-stone-800">
                  <Users className="h-5 w-5 text-stone-600 dark:text-stone-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                    {activeCohorts.length}
                  </p>
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    Active Cohorts
                  </p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-stone-100 p-2 dark:bg-stone-800">
                  <ClipboardList className="h-5 w-5 text-stone-600 dark:text-stone-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                    {pendingSubmissions.length}
                  </p>
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    Pending Reviews
                  </p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-stone-100 p-2 dark:bg-stone-800">
                  <Calendar className="h-5 w-5 text-stone-600 dark:text-stone-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                    {upcomingSessions.length}
                  </p>
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    Upcoming Sessions
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Cohort Grid */}
          <h2 className="mb-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            Your Cohorts
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {cohorts.map((cohort) => (
              <CohortCard
                key={cohort.id}
                cohort={cohort}
                onSelect={() => onSelectCohort?.(cohort.id)}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Cohort detail view
  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Cohort Header */}
        <div className="mb-6">
          <button
            onClick={() => onSelectCohort?.("")}
            className="mb-2 text-sm text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-300"
          >
            ← Back to cohorts
          </button>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                {selectedCohort.name}
              </h1>
              <p className="mt-1 text-stone-500 dark:text-stone-400">
                {selectedCohort.courseName}
              </p>
            </div>
            <button
              onClick={() => onScheduleSession?.(selectedCohort.id)}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
            >
              Schedule Session
            </button>
          </div>
        </div>

        {/* Analytics Cards */}
        {analytics && (
          <div className="mb-6 grid gap-4 sm:grid-cols-4">
            <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <p className="text-sm text-stone-500 dark:text-stone-400">
                Total Learners
              </p>
              <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                {analytics.totalLearners}
              </p>
            </div>
            <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <p className="text-sm text-stone-500 dark:text-stone-400">
                Avg Progress
              </p>
              <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                {analytics.averageProgress}%
              </p>
            </div>
            <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <p className="text-sm text-stone-500 dark:text-stone-400">
                Avg Attendance
              </p>
              <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                {analytics.averageAttendance}%
              </p>
            </div>
            <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <p className="text-sm text-stone-500 dark:text-stone-400">
                At Risk
              </p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                {analytics.completionDistribution.atRisk}
              </p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="mb-6 flex gap-1 rounded-lg border border-stone-200 bg-white p-1 dark:border-stone-800 dark:bg-stone-900">
          {(
            ["learners", "sessions", "assignments", "announcements"] as const
          ).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === tab
                  ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                  : "text-stone-600 hover:text-neutral-900 dark:text-stone-400 dark:hover:text-neutral-100"
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          {activeTab === "learners" && (
            <div className="divide-y divide-stone-100 dark:divide-stone-800">
              {learners
                .filter((learner: any) => learner.cohortId === selectedCohort.id)
                .map((learner) => (
                <LearnerRow
                  key={learner.id}
                  learner={learner}
                  onView={() => onViewLearner?.(learner.id)}
                />
              ))}
            </div>
          )}

          {activeTab === "sessions" && (
            <div className="space-y-4 p-4">
              {sessions.map((session) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  onStart={() => onStartSession?.(session.id)}
                  onEdit={() => onEditSession?.(session.id)}
                />
              ))}
            </div>
          )}

          {activeTab === "assignments" && (
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              {submissions.map((submission) => (
                <SubmissionCard
                  key={submission.id}
                  submission={submission}
                  onGrade={() => onGradeSubmission?.(submission.id)}
                />
              ))}
              {submissions.length === 0 && (
                <p className="col-span-2 py-8 text-center text-stone-500 dark:text-stone-400">
                  No submissions to review
                </p>
              )}
            </div>
          )}

          {activeTab === "announcements" && (
            <div className="p-4">
              <button
                onClick={() => onCreateAnnouncement?.(selectedCohort.id)}
                className="mb-4 w-full rounded-lg border-2 border-dashed border-stone-300 px-4 py-4 text-sm font-medium text-stone-500 transition-colors hover:border-stone-400 hover:text-stone-600 dark:border-stone-700 dark:text-stone-400 dark:hover:border-stone-600 dark:hover:text-stone-300"
              >
                + Post New Announcement
              </button>
              <div className="space-y-3">
                {announcements.map((announcement) => (
                  <div
                    key={announcement.id}
                    className="rounded-lg border border-stone-200 p-4 dark:border-stone-800"
                  >
                    <div className="mb-2 flex items-start justify-between">
                      <h4 className="font-medium text-neutral-900 dark:text-neutral-100">
                        {announcement.title}
                      </h4>
                      <span className="text-xs text-stone-500 dark:text-stone-400">
                        {new Date(announcement.createdAt).toLocaleDateString(
                          "en-US",
                          {
                            month: "short",
                            day: "numeric",
                          }
                        )}
                      </span>
                    </div>
                    <p className="text-sm text-stone-600 dark:text-stone-400">
                      {announcement.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
