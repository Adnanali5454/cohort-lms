// =============================================================================
// Data Types
// =============================================================================

export interface User {
  id: string;
  name: string;
  email: string;
  role: "learner" | "mentor" | "admin" | "super_admin";
  status: "active" | "inactive";
  createdAt: string;
  lastLogin: string | null;
  avatarUrl: string | null;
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

export interface ReportOverview {
  totalUsers: number;
  totalLearners: number;
  totalMentors: number;
  totalAdmins: number;
  activeCourses: number;
  activeCohorts: number;
  completedCohorts: number;
  totalPlacements: number;
}

export interface CompletionMetrics {
  averageCompletionRate: number;
  averageAttendance: number;
  averageNps: number;
  averageCsat: number;
}

export interface MonthlyData {
  month: string;
  count: number;
}

export interface Reports {
  overview: ReportOverview;
  completionMetrics: CompletionMetrics;
  monthlyEnrollments: MonthlyData[];
  placementsByMonth: MonthlyData[];
}

// =============================================================================
// Component Props
// =============================================================================

export interface AdminConsoleProps {
  currentUser: User;
  users: User[];
  courses: Course[];
  cohorts: Cohort[];
  feedback: Feedback[];
  placements: Placement[];
  reports: Reports;
  onCreateUser?: () => void;
  onEditUser?: (userId: string) => void;
  onDeactivateUser?: (userId: string) => void;
  onActivateUser?: (userId: string) => void;
  onCreateCourse?: () => void;
  onEditCourse?: (courseId: string) => void;
  onArchiveCourse?: (courseId: string) => void;
  onPublishCourse?: (courseId: string) => void;
  onCreateCohort?: () => void;
  onEditCohort?: (cohortId: string) => void;
  onViewCohort?: (cohortId: string) => void;
  onArchiveCohort?: (cohortId: string) => void;
  onAddPlacement?: () => void;
  onEditPlacement?: (placementId: string) => void;
  onDeletePlacement?: (placementId: string) => void;
  onExportReport?: (reportType: string, format: "csv" | "pdf") => void;
  isExportingReport?: boolean;
}
