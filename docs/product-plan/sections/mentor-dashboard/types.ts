// =============================================================================
// Data Types
// =============================================================================

export interface User {
  id: string
  name: string
  email: string
  role: 'learner' | 'mentor' | 'admin' | 'super_admin'
  avatarUrl: string | null
}

export interface CohortSummary {
  id: string
  name: string
  courseName: string
  courseId: string
  startDate: string
  endDate: string
  status: 'upcoming' | 'active' | 'completed' | 'archived'
  learnerCount: number
  averageProgress: number
  averageAttendance: number
  pendingSubmissions: number
}

export interface Cohort {
  id: string
  name: string
  courseName: string
  startDate: string
  endDate: string
  status: 'upcoming' | 'active' | 'completed' | 'archived'
}

export interface Learner {
  id: string
  name: string
  email: string
  avatarUrl: string | null
  progress: number
  attendance: number
  assignmentsCompleted: number
  assignmentsTotal: number
  lastActive: string
  status: 'ahead' | 'on_track' | 'at_risk'
}

export interface Session {
  id: string
  title: string
  scheduledAt: string
  duration: string
  meetingLink: string | null
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled'
  attendeeCount: number | null
}

export interface AttendanceRecord {
  learnerId: string
  learnerName: string
  attended: boolean
}

export interface SessionAttendance {
  sessionId: string
  sessionTitle: string
  records: AttendanceRecord[]
}

export interface Submission {
  id: string
  assignmentId: string
  assignmentTitle: string
  learnerId: string
  learnerName: string
  submittedAt: string
  submissionType: 'file' | 'link'
  submissionUrl?: string
  submissionFileUrl?: string
  status: 'pending_review' | 'graded'
  score: number | null
  feedback: string | null
}

export interface Announcement {
  id: string
  cohortId: string
  title: string
  content: string
  createdAt: string
}

export interface CohortAnalytics {
  cohortId: string
  totalLearners: number
  averageProgress: number
  averageAttendance: number
  completionDistribution: {
    ahead: number
    onTrack: number
    atRisk: number
  }
  attendanceTrend: Array<{
    week: string
    percentage: number
  }>
  assignmentCompletionRate: number
  averageAssignmentScore: number
}

// =============================================================================
// Component Props
// =============================================================================

export interface MentorDashboardProps {
  /** The logged-in mentor */
  currentUser: User
  /** List of cohorts assigned to this mentor */
  cohorts: CohortSummary[]
  /** Currently selected cohort for detail view */
  selectedCohort: Cohort | null
  /** Learners in the selected cohort */
  learners: Learner[]
  /** Sessions for the selected cohort */
  sessions: Session[]
  /** Attendance records for sessions */
  attendance: SessionAttendance[]
  /** Submissions pending review */
  submissions: Submission[]
  /** Announcements for the selected cohort */
  announcements: Announcement[]
  /** Analytics for the selected cohort */
  analytics: CohortAnalytics | null

  // Callbacks
  /** Called when mentor selects a cohort to view */
  onSelectCohort?: (cohortId: string) => void
  /** Called when mentor wants to view a learner's details */
  onViewLearner?: (learnerId: string) => void
  /** Called when mentor schedules a new session */
  onScheduleSession?: (cohortId: string) => void
  /** Called when mentor edits a session */
  onEditSession?: (sessionId: string) => void
  /** Called when mentor cancels a session */
  onCancelSession?: (sessionId: string) => void
  /** Called when mentor starts a session */
  onStartSession?: (sessionId: string) => void
  /** Called when mentor updates attendance for a session */
  onUpdateAttendance?: (sessionId: string, records: AttendanceRecord[]) => void
  /** Called when mentor grades a submission */
  onGradeSubmission?: (submissionId: string, score: number, feedback: string) => void
  /** Called when mentor creates an announcement */
  onCreateAnnouncement?: (cohortId: string, title: string, content: string) => void
  /** Called when mentor deletes an announcement */
  onDeleteAnnouncement?: (announcementId: string) => void
}
