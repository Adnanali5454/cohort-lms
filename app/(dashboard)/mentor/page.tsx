"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { MentorDashboard } from "@/app/components/mentor";
import type { CohortAnalytics, CohortSummary, Learner, Session, Submission, Announcement } from "@/app/components/mentor";
import {
  SessionModal,
  GradeSubmissionModal,
  AnnouncementModal,
  ConfirmModal,
} from "@/app/components/modals";
import { CohortPerformanceCharts } from "@/app/components/mentor/CohortPerformanceCharts";

interface DashboardData {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    avatarUrl: string | null;
  };
  stats: {
    totalCohorts: number;
    activeCohorts: number;
    totalLearners: number;
    atRiskLearners: number;
    pendingSubmissions: number;
  };
  cohorts: CohortSummary[];
  learners: Learner[];
  sessions: Session[];
  submissions: Submission[];
  announcements: Announcement[];
}

interface SessionFormData {
  cohortId: string;
  title: string;
  description?: string;
  scheduledAt: string;
  duration: string;
  meetingLink: string | null;
  status: "scheduled" | "in_progress" | "completed" | "cancelled";
}

interface AnnouncementFormData {
  cohortId: string;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
}

export default function MentorPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal states
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [gradeModalOpen, setGradeModalOpen] = useState(false);
  const [announcementModalOpen, setAnnouncementModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  // Edit states
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [selectedCohortId, setSelectedCohortId] = useState<string>("");
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);

  // Delete target
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "session" | "announcement";
    id: string;
    name: string;
  } | null>(null);

  // Selected cohort for analytics
  const [selectedCohort, setSelectedCohort] = useState<{
    id: string;
    name: string;
    courseName: string;
    startDate: string;
    endDate: string;
    status: "upcoming" | "active" | "completed" | "archived";
  } | null>(null);

  const [analytics, setAnalytics] = useState<CohortAnalytics | null>(null);

  useEffect(() => {
    fetchDashboard();
  }, []);

  async function fetchDashboard() {
    try {
      setLoading(true);
      const res = await fetch("/api/mentor/dashboard");
      if (res.ok) {
        const data = await res.json();
        setData(data);
      } else {
        const errorData = await res.json().catch(() => ({}));
        setError(errorData.error || "Failed to fetch dashboard data");
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
      setError("Failed to fetch dashboard data");
    } finally {
      setLoading(false);
    }
  }

  const handleSelectCohort = async (cohortId: string) => {
    if (cohortId === "") {
      setSelectedCohort(null);
      setAnalytics(null);
    } else {
      const cohort = data?.cohorts.find((c) => c.id === cohortId);
      if (cohort) {
        setSelectedCohort({
          id: cohort.id,
          name: cohort.name,
          courseName: cohort.courseName,
          startDate: cohort.startDate,
          endDate: cohort.endDate,
          status: cohort.status,
        });

        // Fetch analytics for this cohort
        try {
          const res = await fetch(`/api/mentor/cohorts/${cohortId}/analytics`);
          if (res.ok) {
            const json = await res.json();
            const d = json.data || json;
            setAnalytics({
              cohortId: d.cohortId,
              totalLearners: d.overview?.totalLearners ?? cohort.learnerCount,
              averageProgress: d.overview?.avgProgress ?? cohort.averageProgress,
              averageAttendance: d.overview?.attendanceRate ?? cohort.averageAttendance,
              completionDistribution: {
                ahead: d.statusDistribution?.ahead ?? 0,
                onTrack: d.statusDistribution?.on_track ?? 0,
                atRisk: d.statusDistribution?.at_risk ?? 0,
              },
              attendanceTrend: (d.attendanceStats || []).map((s: { title: string; attendanceRate: number }) => ({
                week: s.title,
                percentage: Math.round(s.attendanceRate),
              })),
              assignmentCompletionRate: d.assignmentStats?.length
                ? d.assignmentStats.reduce((sum: number, a: { submissionRate: number }) => sum + a.submissionRate, 0) / d.assignmentStats.length
                : 0,
              averageAssignmentScore: d.assignmentStats?.length
                ? d.assignmentStats.filter((a: { avgScore: number | null }) => a.avgScore !== null).reduce((sum: number, a: { avgScore: number | null }) => sum + (a.avgScore ?? 0), 0) / (d.assignmentStats.filter((a: { avgScore: number | null }) => a.avgScore !== null).length || 1)
                : 0,
            });
          }
        } catch (err) {
          console.error("Failed to fetch cohort analytics:", err);
          // Use fallback analytics
          setAnalytics({
            cohortId: cohort.id,
            totalLearners: cohort.learnerCount,
            averageProgress: cohort.averageProgress,
            averageAttendance: cohort.averageAttendance,
            completionDistribution: {
              ahead: Math.floor(cohort.learnerCount * 0.2),
              onTrack: Math.floor(cohort.learnerCount * 0.5),
              atRisk: Math.floor(cohort.learnerCount * 0.3),
            },
            attendanceTrend: [
              { week: "Week 1", percentage: 96 },
              { week: "Week 2", percentage: 92 },
              { week: "Week 3", percentage: 88 },
              { week: "Week 4", percentage: 85 },
              { week: "Week 5", percentage: cohort.averageAttendance },
            ],
            assignmentCompletionRate: 72,
            averageAssignmentScore: 84,
          });
        }
      }
    }
  };

  const handleViewLearner = (learnerId: string) => {
    router.push(`/mentor/learners/${learnerId}`);
  };

  const handleScheduleSession = (cohortId: string) => {
    setEditingSession(null);
    setSelectedCohortId(cohortId);
    setSessionModalOpen(true);
  };

  const handleEditSession = (sessionId: string) => {
    const session = data?.sessions.find((s) => s.id === sessionId);
    if (session) {
      setEditingSession(session);
      setSelectedCohortId((session as any).cohortId || "");
      setSessionModalOpen(true);
    }
  };

  const handleStartSession = async (sessionId: string) => {
    const session = data?.sessions.find((s) => s.id === sessionId);
    if (session) {
      // In a real app, you'd call an API to update the session status
      if (session.meetingLink) {
        window.open(session.meetingLink, "_blank");
      }
    }
  };

  const handleSessionSubmit = async (data: Record<string, unknown>) => {
    const sessionData = data as unknown as SessionFormData;
    const payload = {
      ...sessionData,
      duration: parseInt(sessionData.duration, 10),
    };
    const url = editingSession ? `/api/sessions/${editingSession.id}` : "/api/sessions";
    const method = editingSession ? "PATCH" : "POST";

    let res: Response;
    try {
      res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.error("Failed to save session:", err);
      alert("Network error. Please check your connection and try again.");
      // Re-throw so SessionModal keeps itself open with the form state intact.
      throw err;
    }

    if (!res.ok) {
      let msg = editingSession
        ? "Failed to update session."
        : "Failed to schedule session.";
      try {
        const errBody = await res.json();
        if (errBody?.error) msg = errBody.error;
      } catch { /* keep default */ }
      alert(msg);
      throw new Error(msg);
    }

    // Success path: surface best-effort provider-sync warnings (PATCH only),
    // refresh data. The SessionModal closes itself via onClose() after this
    // resolves — no need to setSessionModalOpen(false) here.
    if (editingSession) {
      try {
        const body = await res.json();
        const warnings = body?._warnings as { provider: string; message: string }[] | undefined;
        if (warnings && warnings.length > 0) {
          const providers = warnings.map((w) => w.provider).join(", ");
          alert(
            `Session updated in LMS, but we couldn't sync the new time to: ${providers}. ` +
            `Please update the meeting manually on that platform.`
          );
        }
      } catch { /* ignore */ }
    }
    fetchDashboard();
  };

  const handleGradeSubmission = (submissionId: string) => {
    const submission = data?.submissions.find((s) => s.id === submissionId);
    if (submission) {
      setSelectedSubmission(submission);
      setGradeModalOpen(true);
    }
  };

  const handleGradeSubmit = async (id: string, score: number, feedback: string) => {
    try {
      const res = await fetch(`/api/mentor/submissions/${id}/grade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score, feedback }),
      });
      if (res.ok) {
        fetchDashboard();
      }
    } catch (err) {
      console.error("Failed to grade submission:", err);
    }
    setGradeModalOpen(false);
    setSelectedSubmission(null);
  };

  const handleCreateAnnouncement = (cohortId: string) => {
    setSelectedCohortId(cohortId || data?.cohorts[0]?.id || "");
    setAnnouncementModalOpen(true);
  };

  const handleAnnouncementSubmit = async (formData: AnnouncementFormData) => {
    try {
      const res = await fetch("/api/mentor/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cohortId: formData.cohortId,
          title: formData.title,
          content: formData.content,
        }),
      });
      if (res.ok) {
        fetchDashboard();
      }
    } catch (err) {
      console.error("Failed to create announcement:", err);
    }
    setAnnouncementModalOpen(false);
  };

  const handleDeleteAnnouncement = (announcementId: string) => {
    const announcement = data?.announcements.find((a) => a.id === announcementId);
    if (announcement) {
      setDeleteTarget({
        type: "announcement",
        id: announcementId,
        name: announcement.title,
      });
      setConfirmModalOpen(true);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      if (deleteTarget.type === "announcement") {
        const res = await fetch(`/api/announcements?id=${deleteTarget.id}`, {
          method: "DELETE",
        });
        if (res.ok) {
          fetchDashboard();
        }
      }
    } catch (err) {
      console.error("Failed to delete:", err);
    }
    setConfirmModalOpen(false);
    setDeleteTarget(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-neutral-900" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <p className="text-lg font-medium text-neutral-900 dark:text-neutral-100">
            Failed to load dashboard
          </p>
          <p className="mt-2 text-stone-500">{error}</p>
          <button
            onClick={() => fetchDashboard()}
            className="mt-4 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Performance Charts Section */}
      <div className="mb-8">
        <h2 className="mb-4 text-2xl font-bold text-stone-900 dark:text-stone-100">
          Cohort Performance Overview
        </h2>
        <CohortPerformanceCharts cohorts={data.cohorts} />
      </div>

      <MentorDashboard
        currentUser={{
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          role: "mentor",
          avatarUrl: data.user.avatarUrl,
        }}
        cohorts={data.cohorts}
        learners={data.learners}
        sessions={data.sessions}
        attendance={[]}
        submissions={data.submissions}
        announcements={data.announcements}
        selectedCohort={selectedCohort}
        analytics={analytics}
        onSelectCohort={handleSelectCohort}
        onViewLearner={handleViewLearner}
        onScheduleSession={handleScheduleSession}
        onEditSession={handleEditSession}
        onStartSession={handleStartSession}
        onGradeSubmission={handleGradeSubmission}
        onCreateAnnouncement={handleCreateAnnouncement}
        onDeleteAnnouncement={handleDeleteAnnouncement}
      />

      {/* Session Modal */}
      <SessionModal
        isOpen={sessionModalOpen}
        onClose={() => {
          setSessionModalOpen(false);
          setEditingSession(null);
        }}
        onSubmit={handleSessionSubmit}
        session={editingSession}
        cohorts={data.cohorts.map((c) => ({ id: c.id, name: c.name }))}
        defaultCohortId={selectedCohortId}
        title={editingSession ? "Edit Session" : "Schedule Session"}
      />

      {/* Grade Submission Modal */}
      <GradeSubmissionModal
        isOpen={gradeModalOpen}
        onClose={() => {
          setGradeModalOpen(false);
          setSelectedSubmission(null);
        }}
        onSubmit={handleGradeSubmit}
        submission={selectedSubmission}
        maxScore={100}
      />

      {/* Announcement Modal */}
      <AnnouncementModal
        isOpen={announcementModalOpen}
        onClose={() => setAnnouncementModalOpen(false)}
        onSubmit={handleAnnouncementSubmit}
        cohorts={data.cohorts.map((c) => ({ id: c.id, name: c.name }))}
        defaultCohortId={selectedCohortId}
        authorId={data.user.id}
        authorName={data.user.name}
      />

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={confirmModalOpen}
        onClose={() => {
          setConfirmModalOpen(false);
          setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDelete}
        title={`Delete ${deleteTarget?.type === "session" ? "Session" : "Announcement"}?`}
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </>
  );
}
