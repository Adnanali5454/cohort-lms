// =============================================================================
// Store Types - Unified data types for the application
// =============================================================================

export interface User {
  id: string;
  name: string;
  email: string;
  role: "learner" | "mentor" | "admin" | "super_admin";
  status: "active" | "inactive";
  avatarUrl: string | null;
  createdAt: string;
  lastLogin: string | null;
  organizationId?: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  duration: string;
  type: "live" | "hybrid" | "recorded";
  moduleCount: number;
  assignmentCount: number;
  assessmentCount: number;
  certificateEnabled: boolean;
  status: "draft" | "active" | "archived";
  activeCohorts: number;
  totalLearners: number;
  createdAt: string;
}

export interface Cohort {
  id: string;
  name: string;
  courseId: string;
  courseName: string;
  mentorId: string;
  mentorName: string;
  startDate: string;
  endDate: string;
  status: "upcoming" | "active" | "completed" | "archived";
  learnerCount: number;
  maxLearners: number;
  averageProgress: number;
  averageAttendance: number;
}

export interface Session {
  id: string;
  cohortId: string;
  title: string;
  description?: string;
  scheduledAt: string;
  duration: string;
  meetingLink: string | null;
  status: "scheduled" | "in_progress" | "completed" | "cancelled";
  attendeeCount: number | null;
}

export interface Assignment {
  id: string;
  cohortId: string;
  title: string;
  description: string;
  dueDate: string;
  maxScore: number;
  submissionType: "file" | "link";
  submissionsCount: number;
  gradedCount: number;
  createdAt: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  learnerId: string;
  learnerName: string;
  submittedAt: string;
  submissionType: "file" | "link";
  submissionUrl?: string;
  status: "pending_review" | "graded";
  score: number | null;
  feedback: string | null;
}

export interface Announcement {
  id: string;
  cohortId: string;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  createdAt: string;
}

export interface Feedback {
  id: string;
  userId: string;
  userName: string;
  type: "course" | "session";
  courseId?: string;
  courseName?: string;
  sessionId?: string;
  sessionTitle?: string;
  rating: number;
  npsScore: number;
  comment: string;
  createdAt: string;
}

export interface Placement {
  id: string;
  userId: string;
  userName: string;
  courseId: string;
  courseName: string;
  cohortName: string;
  company: string;
  role: string;
  ctc: number;
  placementDate: string;
  mentorNotes: string | null;
}

export interface Notification {
  id: string;
  userId: string;
  type: "info" | "success" | "warning" | "error";
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  link?: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  customDomain: string | null;
  createdAt: string;
}

export interface FeatureFlag {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  category: "modules" | "feedback" | "integrations" | "advanced";
}

export interface Integration {
  id: string;
  name: string;
  type: "video_conferencing" | "storage" | "communication" | "email";
  description: string;
  status: "connected" | "disconnected" | "error";
  connectedAt: string | null;
  accountEmail?: string;
}

// =============================================================================
// Store State
// =============================================================================

export interface AppState {
  // Current user
  currentUser: User | null;
  currentOrganization: Organization | null;

  // Data
  users: User[];
  courses: Course[];
  cohorts: Cohort[];
  sessions: Session[];
  assignments: Assignment[];
  submissions: Submission[];
  announcements: Announcement[];
  feedback: Feedback[];
  placements: Placement[];
  notifications: Notification[];
  featureFlags: FeatureFlag[];
  integrations: Integration[];

  // UI State
  toasts: Toast[];
}

export interface Toast {
  id: string;
  type: "success" | "error" | "info" | "warning";
  title: string;
  message?: string;
}

// =============================================================================
// Actions
// =============================================================================

export interface AppActions {
  // Users
  addUser: (user: Omit<User, "id" | "createdAt" | "lastLogin">) => void;
  updateUser: (id: string, updates: Partial<User>) => void;
  deleteUser: (id: string) => void;

  // Courses
  addCourse: (course: Omit<Course, "id" | "createdAt" | "activeCohorts" | "totalLearners">) => void;
  updateCourse: (id: string, updates: Partial<Course>) => void;
  deleteCourse: (id: string) => void;

  // Cohorts
  addCohort: (cohort: Omit<Cohort, "id" | "averageProgress" | "averageAttendance" | "learnerCount">) => void;
  updateCohort: (id: string, updates: Partial<Cohort>) => void;
  deleteCohort: (id: string) => void;

  // Sessions
  addSession: (session: Omit<Session, "id" | "attendeeCount">) => void;
  updateSession: (id: string, updates: Partial<Session>) => void;
  deleteSession: (id: string) => void;

  // Assignments
  addAssignment: (assignment: Omit<Assignment, "id" | "createdAt" | "submissionsCount" | "gradedCount">) => void;
  updateAssignment: (id: string, updates: Partial<Assignment>) => void;
  deleteAssignment: (id: string) => void;

  // Submissions
  gradeSubmission: (id: string, score: number, feedback: string) => void;

  // Announcements
  addAnnouncement: (announcement: Omit<Announcement, "id" | "createdAt">) => void;
  deleteAnnouncement: (id: string) => void;

  // Placements
  addPlacement: (placement: Omit<Placement, "id">) => void;
  updatePlacement: (id: string, updates: Partial<Placement>) => void;
  deletePlacement: (id: string) => void;

  // Organization
  updateOrganization: (updates: Partial<Organization>) => void;

  // Feature Flags
  toggleFeature: (id: string, enabled: boolean) => void;

  // Integrations
  connectIntegration: (id: string, accountEmail: string) => void;
  disconnectIntegration: (id: string) => void;

  // Notifications
  addNotification: (notification: Omit<Notification, "id" | "createdAt" | "read">) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Toasts
  showToast: (toast: Omit<Toast, "id">) => void;
  dismissToast: (id: string) => void;
}
