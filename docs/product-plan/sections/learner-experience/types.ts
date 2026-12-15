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

export interface Course {
  id: string
  title: string
  description: string
  duration: string
  certificateEnabled: boolean
}

export interface Cohort {
  id: string
  name: string
  courseId: string
  startDate: string
  endDate: string
  status: 'upcoming' | 'active' | 'completed' | 'archived'
  mentorName: string
}

export interface Progress {
  completionPercentage: number
  attendancePercentage: number
  assignmentsCompleted: number
  assignmentsTotal: number
  assessmentAverage: number
  lastActivityDate: string
}

export interface Content {
  id: string
  title: string
  type: 'video' | 'pdf' | 'link'
  duration?: string
  isCompleted: boolean
  isLocked?: boolean
  videoUrl?: string
  pdfUrl?: string
  externalUrl?: string
}

export interface Module {
  id: string
  title: string
  order: number
  isCompleted: boolean
  completedContentCount: number
  totalContentCount: number
  contents: Content[]
}

export interface LiveSession {
  id: string
  title: string
  scheduledAt: string
  duration?: string
  meetingLink?: string
  mentorName?: string
  attended?: boolean
}

export interface Assignment {
  id: string
  title: string
  description?: string
  dueDate: string
  submissionType: 'file' | 'link'
  maxScore: number
  status: 'not_started' | 'pending' | 'submitted' | 'graded'
  score?: number
  feedback?: string
}

export interface Assessment {
  id: string
  title: string
  description?: string
  duration: string
  questionCount: number
  status: 'not_started' | 'in_progress' | 'completed'
  score?: number
  maxScore?: number
  completedAt?: string
}

export interface Announcement {
  id: string
  title: string
  content: string
  authorName: string
  createdAt: string
  isRead: boolean
}

export interface Certificate {
  id: string
  courseTitle: string
  learnerName: string
  completedAt: string
  certificateUrl: string
}

// =============================================================================
// Component Props
// =============================================================================

export interface LearnerExperienceProps {
  /** The logged-in learner */
  currentUser: User
  /** The course the learner is enrolled in */
  course: Course
  /** The cohort the learner belongs to */
  cohort: Cohort
  /** Learner's progress through the course */
  progress: Progress
  /** Course modules with content */
  modules: Module[]
  /** Next scheduled live session */
  upcomingSession: LiveSession | null
  /** Past sessions with attendance */
  pastSessions: LiveSession[]
  /** Assignments that need to be completed */
  pendingAssignments: Assignment[]
  /** Completed and graded assignments */
  completedAssignments: Assignment[]
  /** Assessments that need to be attempted */
  pendingAssessments: Assessment[]
  /** Completed assessments with scores */
  completedAssessments: Assessment[]
  /** Cohort announcements */
  announcements: Announcement[]
  /** Certificate if course is completed */
  certificate: Certificate | null

  // Callbacks
  /** Called when learner clicks to view content */
  onViewContent?: (contentId: string) => void
  /** Called when learner wants to join a live session */
  onJoinSession?: (sessionId: string) => void
  /** Called when learner submits an assignment */
  onSubmitAssignment?: (assignmentId: string) => void
  /** Called when learner starts an assessment */
  onStartAssessment?: (assessmentId: string) => void
  /** Called when learner downloads their certificate */
  onDownloadCertificate?: (certificateId: string) => void
  /** Called when learner marks an announcement as read */
  onMarkAnnouncementRead?: (announcementId: string) => void
}
