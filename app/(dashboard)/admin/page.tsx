"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AdminConsole } from "@/app/components/admin";
import type { User, Course, Cohort, Feedback, Placement, Reports } from "@/app/components/admin";
import {
  UserModal,
  CourseModal,
  CohortModal,
  ConfirmModal,
} from "@/app/components/modals";
import OnboardingWizard from "@/app/components/onboarding/OnboardingWizard";

interface DashboardData {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    avatarUrl: string | null;
    onboardingCompleted: boolean;
  };
  users: User[];
  courses: Course[];
  cohorts: Cohort[];
  feedback: Feedback[];
  placements: Placement[];
  reports: Reports;
}

export default function AdminPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exportLoading, setExportLoading] = useState(false);

  // Onboarding state
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Modal states
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [cohortModalOpen, setCohortModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  // Edit states
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [editingCohort, setEditingCohort] = useState<Cohort | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "user" | "course" | "cohort";
    id: string;
    name: string;
  } | null>(null);

  useEffect(() => {
    fetchDashboard();
  }, []);

  async function fetchDashboard() {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/dashboard");
      if (res.ok) {
        const data = await res.json();
        setData(data);
        const tourCompleted = typeof window !== "undefined" ? localStorage.getItem("lms_tour_completed") : null;
        if (data.user.onboardingCompleted === false && !tourCompleted) {
          setShowOnboarding(true);
        }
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

  // User handlers
  const handleCreateUser = () => {
    setEditingUser(null);
    setUserModalOpen(true);
  };

  const handleEditUser = (userId: string) => {
    router.push(`/admin/users/${userId}`);
  };

  const handleDeactivateUser = async (userId: string) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "inactive" }),
      });
      if (res.ok) {
        fetchDashboard();
      }
    } catch (err) {
      console.error("Failed to deactivate user:", err);
    }
  };

  const handleActivateUser = async (userId: string) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "active" }),
      });
      if (res.ok) {
        fetchDashboard();
      }
    } catch (err) {
      console.error("Failed to activate user:", err);
    }
  };

  const handleUserSubmit = async (userData: Omit<User, "id" | "createdAt" | "lastLogin">) => {
    try {
      if (editingUser) {
        const res = await fetch(`/api/admin/users/${editingUser.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(userData),
        });
        if (res.ok) {
          fetchDashboard();
        }
      } else {
        const res = await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(userData),
        });
        if (res.ok) {
          fetchDashboard();
        }
      }
    } catch (err) {
      console.error("Failed to save user:", err);
    }
    setUserModalOpen(false);
    setEditingUser(null);
  };

  // Course handlers
  const handleCreateCourse = () => {
    router.push("/admin/courses/new");
  };

  const handleEditCourse = (courseId: string) => {
    router.push(`/admin/courses/${courseId}`);
  };

  const handleArchiveCourse = async (courseId: string) => {
    try {
      const res = await fetch(`/api/admin/courses/${courseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "archived" }),
      });
      if (res.ok) {
        fetchDashboard();
      }
    } catch (err) {
      console.error("Failed to archive course:", err);
    }
  };

  const handlePublishCourse = async (courseId: string) => {
    try {
      const res = await fetch(`/api/admin/courses/${courseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "active" }),
      });
      if (res.ok) {
        fetchDashboard();
      }
    } catch (err) {
      console.error("Failed to publish course:", err);
    }
  };

  // Cohort handlers
  const handleCreateCohort = () => {
    router.push("/admin/cohorts/new");
  };

  const handleEditCohort = (cohortId: string) => {
    router.push(`/admin/cohorts/${cohortId}`);
  };

  const handleViewCohort = (cohortId: string) => {
    router.push(`/admin/cohorts/${cohortId}`);
  };

  const handleArchiveCohort = async (cohortId: string) => {
    try {
      const res = await fetch(`/api/admin/cohorts/${cohortId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "archived" }),
      });
      if (res.ok) {
        fetchDashboard();
      }
    } catch (err) {
      console.error("Failed to archive cohort:", err);
    }
  };

  // Placement handlers
  const handleAddPlacement = () => {
    router.push("/admin/placements");
  };

  const handleEditPlacement = (placementId: string) => {
    router.push(`/admin/placements?edit=${placementId}`);
  };

  const handleDeletePlacement = async (placementId: string) => {
    try {
      const res = await fetch(`/api/admin/placements/${placementId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchDashboard();
      }
    } catch (err) {
      console.error("Failed to delete placement:", err);
    }
  };

  // Export handler
  const handleExportReport = async (_reportType: string, _format: "csv" | "pdf") => {
    try {
      setExportLoading(true);
      const res = await fetch("/api/admin/reports/export");
      if (!res.ok) {
        alert("Failed to export report. Please try again.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `dashboard-report-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      alert("Failed to export report. Please try again.");
    } finally {
      setExportLoading(false);
    }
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

  const isNewOrg = data.courses.length === 0 && data.cohorts.length === 0;

  return (
    <>
      {isNewOrg && (
        <div className="mb-8 rounded-xl border border-stone-200 bg-white p-8 dark:border-neutral-700 dark:bg-neutral-800">
          <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
            Welcome to your dashboard
          </h2>
          <p className="mt-2 text-stone-500 dark:text-stone-400">
            Get started by setting up your first course, adding mentors, or inviting learners.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <button
              onClick={() => router.push("/admin/courses/new")}
              className="flex flex-col items-center gap-3 rounded-lg border border-stone-200 bg-stone-50 p-6 text-center transition-colors hover:border-neutral-400 hover:bg-stone-100 dark:border-neutral-600 dark:bg-neutral-700 dark:hover:border-neutral-500 dark:hover:bg-neutral-600"
            >
              <svg className="h-8 w-8 text-neutral-700 dark:text-neutral-300" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
              </svg>
              <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100">Create your first course</span>
              <span className="text-xs text-stone-500 dark:text-stone-400">Set up curriculum and modules</span>
            </button>
            <button
              onClick={() => {
                setEditingUser(null);
                setUserModalOpen(true);
              }}
              className="flex flex-col items-center gap-3 rounded-lg border border-stone-200 bg-stone-50 p-6 text-center transition-colors hover:border-neutral-400 hover:bg-stone-100 dark:border-neutral-600 dark:bg-neutral-700 dark:hover:border-neutral-500 dark:hover:bg-neutral-600"
            >
              <svg className="h-8 w-8 text-neutral-700 dark:text-neutral-300" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
              </svg>
              <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100">Add a mentor</span>
              <span className="text-xs text-stone-500 dark:text-stone-400">Assign instructors to your courses</span>
            </button>
            <button
              onClick={() => {
                setEditingUser(null);
                setUserModalOpen(true);
              }}
              className="flex flex-col items-center gap-3 rounded-lg border border-stone-200 bg-stone-50 p-6 text-center transition-colors hover:border-neutral-400 hover:bg-stone-100 dark:border-neutral-600 dark:bg-neutral-700 dark:hover:border-neutral-500 dark:hover:bg-neutral-600"
            >
              <svg className="h-8 w-8 text-neutral-700 dark:text-neutral-300" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
              </svg>
              <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100">Invite learners</span>
              <span className="text-xs text-stone-500 dark:text-stone-400">Add students to your platform</span>
            </button>
          </div>
        </div>
      )}

      <AdminConsole
        currentUser={{
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          role: "admin",
          status: "active",
          createdAt: new Date().toISOString(),
          lastLogin: null,
          avatarUrl: data.user.avatarUrl,
        }}
        users={data.users}
        courses={data.courses}
        cohorts={data.cohorts}
        feedback={data.feedback}
        placements={data.placements}
        reports={data.reports}
        onCreateUser={handleCreateUser}
        onEditUser={handleEditUser}
        onDeactivateUser={handleDeactivateUser}
        onActivateUser={handleActivateUser}
        onCreateCourse={handleCreateCourse}
        onEditCourse={handleEditCourse}
        onArchiveCourse={handleArchiveCourse}
        onPublishCourse={handlePublishCourse}
        onCreateCohort={handleCreateCohort}
        onEditCohort={handleEditCohort}
        onViewCohort={handleViewCohort}
        onArchiveCohort={handleArchiveCohort}
        onAddPlacement={handleAddPlacement}
        onEditPlacement={handleEditPlacement}
        onDeletePlacement={handleDeletePlacement}
        onExportReport={handleExportReport}
        isExportingReport={exportLoading}
      />

      {/* User Modal */}
      <UserModal
        isOpen={userModalOpen}
        onClose={() => {
          setUserModalOpen(false);
          setEditingUser(null);
        }}
        onSubmit={handleUserSubmit}
        user={editingUser}
        title={editingUser ? "Edit User" : "Create User"}
      />

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={confirmModalOpen}
        onClose={() => {
          setConfirmModalOpen(false);
          setDeleteTarget(null);
        }}
        onConfirm={() => {
          if (deleteTarget) {
            switch (deleteTarget.type) {
              case "user":
                handleDeactivateUser(deleteTarget.id);
                break;
              case "course":
                handleArchiveCourse(deleteTarget.id);
                break;
              case "cohort":
                handleArchiveCohort(deleteTarget.id);
                break;
            }
          }
          setConfirmModalOpen(false);
          setDeleteTarget(null);
        }}
        title={`${deleteTarget?.type === "user" ? "Deactivate" : "Archive"} ${deleteTarget?.type}?`}
        message={`Are you sure you want to ${deleteTarget?.type === "user" ? "deactivate" : "archive"} "${deleteTarget?.name}"?`}
        confirmText={deleteTarget?.type === "user" ? "Deactivate" : "Archive"}
        variant="danger"
      />

      {/* Onboarding Wizard */}
      <OnboardingWizard
        isOpen={showOnboarding}
        onClose={() => setShowOnboarding(false)}
        onComplete={() => setShowOnboarding(false)}
        userName={data.user.name}
      />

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
    </>
  );
}
