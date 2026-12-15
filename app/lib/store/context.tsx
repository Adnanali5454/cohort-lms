"use client";

// =============================================================================
// Store Context - Global state management for the application
// =============================================================================

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import type { AppState, AppActions, Toast } from "./types";
import {
  initialUsers,
  initialCourses,
  initialCohorts,
  initialSessions,
  initialAssignments,
  initialSubmissions,
  initialAnnouncements,
  initialFeedback,
  initialPlacements,
  initialNotifications,
  initialOrganization,
  initialFeatureFlags,
  initialIntegrations,
} from "./initial-data";

// =============================================================================
// Context
// =============================================================================

type AppStore = AppState & AppActions;

const AppContext = createContext<AppStore | null>(null);

// =============================================================================
// Helper Functions
// =============================================================================

const generateId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const getCurrentTimestamp = () => new Date().toISOString();

// =============================================================================
// Provider Component
// =============================================================================

interface AppProviderProps {
  children: ReactNode;
}

export function AppProvider({ children }: AppProviderProps) {
  // State
  const [currentUser, setCurrentUser] = useState(initialUsers[0]); // Default to admin
  const [currentOrganization, setCurrentOrganization] = useState(initialOrganization);
  const [users, setUsers] = useState(initialUsers);
  const [courses, setCourses] = useState(initialCourses);
  const [cohorts, setCohorts] = useState(initialCohorts);
  const [sessions, setSessions] = useState(initialSessions);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [feedback, setFeedback] = useState(initialFeedback);
  const [placements, setPlacements] = useState(initialPlacements);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [featureFlags, setFeatureFlags] = useState(initialFeatureFlags);
  const [integrations, setIntegrations] = useState(initialIntegrations);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // ==========================================================================
  // User Actions
  // ==========================================================================

  const addUser = useCallback<AppActions["addUser"]>((userData) => {
    const newUser = {
      ...userData,
      id: generateId(),
      createdAt: getCurrentTimestamp(),
      lastLogin: null,
    };
    setUsers((prev) => [...prev, newUser]);
  }, []);

  const updateUser = useCallback<AppActions["updateUser"]>((id, updates) => {
    setUsers((prev) =>
      prev.map((user) => (user.id === id ? { ...user, ...updates } : user))
    );
  }, []);

  const deleteUser = useCallback<AppActions["deleteUser"]>((id) => {
    setUsers((prev) => prev.filter((user) => user.id !== id));
  }, []);

  // ==========================================================================
  // Course Actions
  // ==========================================================================

  const addCourse = useCallback<AppActions["addCourse"]>((courseData) => {
    const newCourse = {
      ...courseData,
      id: generateId(),
      createdAt: getCurrentTimestamp(),
      activeCohorts: 0,
      totalLearners: 0,
    };
    setCourses((prev) => [...prev, newCourse]);
  }, []);

  const updateCourse = useCallback<AppActions["updateCourse"]>((id, updates) => {
    setCourses((prev) =>
      prev.map((course) => (course.id === id ? { ...course, ...updates } : course))
    );
  }, []);

  const deleteCourse = useCallback<AppActions["deleteCourse"]>((id) => {
    setCourses((prev) => prev.filter((course) => course.id !== id));
  }, []);

  // ==========================================================================
  // Cohort Actions
  // ==========================================================================

  const addCohort = useCallback<AppActions["addCohort"]>((cohortData) => {
    const newCohort = {
      ...cohortData,
      id: generateId(),
      averageProgress: 0,
      averageAttendance: 0,
      learnerCount: 0,
    };
    setCohorts((prev) => [...prev, newCohort]);
    // Update course's active cohort count
    setCourses((prev) =>
      prev.map((course) =>
        course.id === cohortData.courseId
          ? { ...course, activeCohorts: course.activeCohorts + 1 }
          : course
      )
    );
  }, []);

  const updateCohort = useCallback<AppActions["updateCohort"]>((id, updates) => {
    setCohorts((prev) =>
      prev.map((cohort) => (cohort.id === id ? { ...cohort, ...updates } : cohort))
    );
  }, []);

  const deleteCohort = useCallback<AppActions["deleteCohort"]>((id) => {
    const cohort = cohorts.find((c) => c.id === id);
    if (cohort) {
      setCourses((prev) =>
        prev.map((course) =>
          course.id === cohort.courseId
            ? { ...course, activeCohorts: Math.max(0, course.activeCohorts - 1) }
            : course
        )
      );
    }
    setCohorts((prev) => prev.filter((cohort) => cohort.id !== id));
  }, [cohorts]);

  // ==========================================================================
  // Session Actions
  // ==========================================================================

  const addSession = useCallback<AppActions["addSession"]>((sessionData) => {
    const newSession = {
      ...sessionData,
      id: generateId(),
      attendeeCount: null,
    };
    setSessions((prev) => [...prev, newSession]);
  }, []);

  const updateSession = useCallback<AppActions["updateSession"]>((id, updates) => {
    setSessions((prev) =>
      prev.map((session) => (session.id === id ? { ...session, ...updates } : session))
    );
  }, []);

  const deleteSession = useCallback<AppActions["deleteSession"]>((id) => {
    setSessions((prev) => prev.filter((session) => session.id !== id));
  }, []);

  // ==========================================================================
  // Assignment Actions
  // ==========================================================================

  const addAssignment = useCallback<AppActions["addAssignment"]>((assignmentData) => {
    const newAssignment = {
      ...assignmentData,
      id: generateId(),
      createdAt: getCurrentTimestamp(),
      submissionsCount: 0,
      gradedCount: 0,
    };
    setAssignments((prev) => [...prev, newAssignment]);
  }, []);

  const updateAssignment = useCallback<AppActions["updateAssignment"]>((id, updates) => {
    setAssignments((prev) =>
      prev.map((assignment) =>
        assignment.id === id ? { ...assignment, ...updates } : assignment
      )
    );
  }, []);

  const deleteAssignment = useCallback<AppActions["deleteAssignment"]>((id) => {
    setAssignments((prev) => prev.filter((assignment) => assignment.id !== id));
  }, []);

  // ==========================================================================
  // Submission Actions
  // ==========================================================================

  const gradeSubmission = useCallback<AppActions["gradeSubmission"]>(
    (id, score, feedbackText) => {
      setSubmissions((prev) =>
        prev.map((submission) =>
          submission.id === id
            ? { ...submission, score, feedback: feedbackText, status: "graded" as const }
            : submission
        )
      );
      // Update graded count on assignment
      const submission = submissions.find((s) => s.id === id);
      if (submission) {
        setAssignments((prev) =>
          prev.map((assignment) =>
            assignment.id === submission.assignmentId
              ? { ...assignment, gradedCount: assignment.gradedCount + 1 }
              : assignment
          )
        );
      }
    },
    [submissions]
  );

  // ==========================================================================
  // Announcement Actions
  // ==========================================================================

  const addAnnouncement = useCallback<AppActions["addAnnouncement"]>((announcementData) => {
    const newAnnouncement = {
      ...announcementData,
      id: generateId(),
      createdAt: getCurrentTimestamp(),
    };
    setAnnouncements((prev) => [newAnnouncement, ...prev]);
  }, []);

  const deleteAnnouncement = useCallback<AppActions["deleteAnnouncement"]>((id) => {
    setAnnouncements((prev) => prev.filter((announcement) => announcement.id !== id));
  }, []);

  // ==========================================================================
  // Placement Actions
  // ==========================================================================

  const addPlacement = useCallback<AppActions["addPlacement"]>((placementData) => {
    const newPlacement = {
      ...placementData,
      id: generateId(),
    };
    setPlacements((prev) => [...prev, newPlacement]);
  }, []);

  const updatePlacement = useCallback<AppActions["updatePlacement"]>((id, updates) => {
    setPlacements((prev) =>
      prev.map((placement) =>
        placement.id === id ? { ...placement, ...updates } : placement
      )
    );
  }, []);

  const deletePlacement = useCallback<AppActions["deletePlacement"]>((id) => {
    setPlacements((prev) => prev.filter((placement) => placement.id !== id));
  }, []);

  // ==========================================================================
  // Organization Actions
  // ==========================================================================

  const updateOrganization = useCallback<AppActions["updateOrganization"]>((updates) => {
    setCurrentOrganization((prev) => (prev ? { ...prev, ...updates } : prev));
  }, []);

  // ==========================================================================
  // Feature Flag Actions
  // ==========================================================================

  const toggleFeature = useCallback<AppActions["toggleFeature"]>((id, enabled) => {
    setFeatureFlags((prev) =>
      prev.map((flag) => (flag.id === id ? { ...flag, enabled } : flag))
    );
  }, []);

  // ==========================================================================
  // Integration Actions
  // ==========================================================================

  const connectIntegration = useCallback<AppActions["connectIntegration"]>(
    (id, accountEmail) => {
      setIntegrations((prev) =>
        prev.map((integration) =>
          integration.id === id
            ? {
                ...integration,
                status: "connected" as const,
                connectedAt: getCurrentTimestamp(),
                accountEmail,
              }
            : integration
        )
      );
    },
    []
  );

  const disconnectIntegration = useCallback<AppActions["disconnectIntegration"]>((id) => {
    setIntegrations((prev) =>
      prev.map((integration) =>
        integration.id === id
          ? {
              ...integration,
              status: "disconnected" as const,
              connectedAt: null,
              accountEmail: undefined,
            }
          : integration
      )
    );
  }, []);

  // ==========================================================================
  // Notification Actions
  // ==========================================================================

  const addNotification = useCallback<AppActions["addNotification"]>((notificationData) => {
    const newNotification = {
      ...notificationData,
      id: generateId(),
      createdAt: getCurrentTimestamp(),
      read: false,
    };
    setNotifications((prev) => [newNotification, ...prev]);
  }, []);

  const markNotificationRead = useCallback<AppActions["markNotificationRead"]>((id) => {
    setNotifications((prev) =>
      prev.map((notification) =>
        notification.id === id ? { ...notification, read: true } : notification
      )
    );
  }, []);

  const markAllNotificationsRead = useCallback<AppActions["markAllNotificationsRead"]>(() => {
    setNotifications((prev) =>
      prev.map((notification) => ({ ...notification, read: true }))
    );
  }, []);

  // ==========================================================================
  // Toast Actions
  // ==========================================================================

  const showToast = useCallback<AppActions["showToast"]>((toastData) => {
    const newToast = {
      ...toastData,
      id: generateId(),
    };
    setToasts((prev) => [...prev, newToast]);
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
    }, 5000);
  }, []);

  const dismissToast = useCallback<AppActions["dismissToast"]>((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  // ==========================================================================
  // Context Value
  // ==========================================================================

  const value: AppStore = {
    // State
    currentUser,
    currentOrganization,
    users,
    courses,
    cohorts,
    sessions,
    assignments,
    submissions,
    announcements,
    feedback,
    placements,
    notifications,
    featureFlags,
    integrations,
    toasts,

    // Actions
    addUser,
    updateUser,
    deleteUser,
    addCourse,
    updateCourse,
    deleteCourse,
    addCohort,
    updateCohort,
    deleteCohort,
    addSession,
    updateSession,
    deleteSession,
    addAssignment,
    updateAssignment,
    deleteAssignment,
    gradeSubmission,
    addAnnouncement,
    deleteAnnouncement,
    addPlacement,
    updatePlacement,
    deletePlacement,
    updateOrganization,
    toggleFeature,
    connectIntegration,
    disconnectIntegration,
    addNotification,
    markNotificationRead,
    markAllNotificationsRead,
    showToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// =============================================================================
// Hook
// =============================================================================

export function useAppStore() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppStore must be used within an AppProvider");
  }
  return context;
}
