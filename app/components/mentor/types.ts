// =============================================================================
// Data Types
// =============================================================================

export interface User {
  id: string;
  name: string;
  email: string;
  role: "learner" | "mentor" | "admin" | "super_admin";
  avatarUrl: string | null;
}

export interface CohortSummary {
  id: string;
  name: string;
  courseName: string;
  courseId: string;
  startDate: string;
  endDate: string;
  status: "upcoming" | "active" | "completed" | "archived";
  learnerCount: number;
  averageProgress: number;
  averageAttendance: number;
  pendingSubmissions: number;
}

export interface Cohort {
  id: string;
  name: string;
  courseName: string;
  startDate: string;
  endDate: string;
  status: "upcoming" | "active" | "completed" | "archived";
}

export interface Learner {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  progress: number;
  attendance: number;
  assignmentsCompleted: number;
  assignmentsTotal: number;
  lastActive: string;
  status: "ahead" | "on_track" | "at_risk";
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

export interface AttendanceRecord {
  learnerId: string;
  learnerName: string;
  attended: boolean;
}

export interface SessionAttendance {
  sessionId: string;
  sessionTitle: string;
  records: AttendanceRecord[];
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
  submissionFileUrl?: string;
  status: "pending_review" | "graded";
  score: number | null;
  feedback: string | null;
}

export interface Announcement {
  id: string;
  cohortId: string;
  title: string;
  content: string;
  createdAt: string;
}

export interface CohortAnalytics {
  cohortId: string;
  totalLearners: number;
  averageProgress: number;
  averageAttendance: number;
  completionDistribution: {
    ahead: number;
    onTrack: number;
    atRisk: number;
  };
  attendanceTrend: Array<{
    week: string;
    percentage: number;
  }>;
  assignmentCompletionRate: number;
  averageAssignmentScore: number;
}

// =============================================================================
// Component Props
// =============================================================================

export interface MentorDashboardProps {
  currentUser: User;
  cohorts: CohortSummary[];
  selectedCohort: Cohort | null;
  learners: Learner[];
  sessions: Session[];
  attendance: SessionAttendance[];
  submissions: Submission[];
  announcements: Announcement[];
  analytics: CohortAnalytics | null;
  onSelectCohort?: (cohortId: string) => void;
  onViewLearner?: (learnerId: string) => void;
  onScheduleSession?: (cohortId: string) => void;
  onEditSession?: (sessionId: string) => void;
  onCancelSession?: (sessionId: string) => void;
  onStartSession?: (sessionId: string) => void;
  onUpdateAttendance?: (sessionId: string, records: AttendanceRecord[]) => void;
  onGradeSubmission?: (submissionId: string) => void;
  onCreateAnnouncement?: (cohortId: string) => void;
  onDeleteAnnouncement?: (announcementId: string) => void;
}
