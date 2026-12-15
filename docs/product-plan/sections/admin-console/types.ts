// =============================================================================
// Data Types
// =============================================================================

export interface User {
  id: string
  name: string
  email: string
  role: 'learner' | 'mentor' | 'admin' | 'super_admin'
  status: 'active' | 'inactive'
  createdAt: string
  lastLogin: string | null
  avatarUrl?: string | null
}

export interface Course {
  id: string
  title: string
  description: string
  duration: string
  type: 'live' | 'hybrid' | 'recorded'
  moduleCount: number
  assignmentCount: number
  assessmentCount: number
  certificateEnabled: boolean
  status: 'draft' | 'active' | 'archived'
  activeCohorts: number
  totalLearners: number
  createdAt: string
}

export interface Cohort {
  id: string
  name: string
  courseId: string
  courseName: string
  mentorId: string
  mentorName: string
  startDate: string
  endDate: string
  status: 'upcoming' | 'active' | 'completed' | 'archived'
  learnerCount: number
  maxLearners: number
  averageProgress: number
  averageAttendance: number
}

export interface Feedback {
  id: string
  userId: string
  userName: string
  type: 'course' | 'session'
  courseId?: string
  courseName?: string
  sessionId?: string
  sessionTitle?: string
  rating: number
  npsScore: number
  comment: string
  createdAt: string
}

export interface Placement {
  id: string
  userId: string
  userName: string
  courseId: string
  courseName: string
  cohortName: string
  company: string
  role: string
  ctc: number
  placementDate: string
  mentorNotes: string | null
}

export interface ReportOverview {
  totalUsers: number
  totalLearners: number
  totalMentors: number
  totalAdmins: number
  activeCourses: number
  activeCohorts: number
  completedCohorts: number
  totalPlacements: number
}

export interface CompletionMetrics {
  averageCompletionRate: number
  averageAttendance: number
  averageNps: number
  averageCsat: number
}

export interface MonthlyData {
  month: string
  count: number
}

export interface Reports {
  overview: ReportOverview
  completionMetrics: CompletionMetrics
  monthlyEnrollments: MonthlyData[]
  placementsByMonth: MonthlyData[]
}

// =============================================================================
// Component Props
// =============================================================================

export interface AdminConsoleProps {
  /** The logged-in admin */
  currentUser: User
  /** All users in the organization */
  users: User[]
  /** All courses offered */
  courses: Course[]
  /** All cohorts */
  cohorts: Cohort[]
  /** Learner feedback */
  feedback: Feedback[]
  /** Placement records */
  placements: Placement[]
  /** Report data and metrics */
  reports: Reports

  // User management callbacks
  /** Called when admin creates a new user */
  onCreateUser?: (user: Omit<User, 'id' | 'createdAt' | 'lastLogin'>) => void
  /** Called when admin edits a user */
  onEditUser?: (userId: string) => void
  /** Called when admin deactivates a user */
  onDeactivateUser?: (userId: string) => void
  /** Called when admin reactivates a user */
  onActivateUser?: (userId: string) => void

  // Course management callbacks
  /** Called when admin creates a new course */
  onCreateCourse?: () => void
  /** Called when admin edits a course */
  onEditCourse?: (courseId: string) => void
  /** Called when admin archives a course */
  onArchiveCourse?: (courseId: string) => void
  /** Called when admin publishes a draft course */
  onPublishCourse?: (courseId: string) => void

  // Cohort management callbacks
  /** Called when admin creates a new cohort */
  onCreateCohort?: () => void
  /** Called when admin edits a cohort */
  onEditCohort?: (cohortId: string) => void
  /** Called when admin views cohort details */
  onViewCohort?: (cohortId: string) => void
  /** Called when admin archives a cohort */
  onArchiveCohort?: (cohortId: string) => void

  // Placement callbacks
  /** Called when admin adds a placement record */
  onAddPlacement?: () => void
  /** Called when admin edits a placement */
  onEditPlacement?: (placementId: string) => void
  /** Called when admin deletes a placement */
  onDeletePlacement?: (placementId: string) => void

  // Report callbacks
  /** Called when admin exports report data */
  onExportReport?: (reportType: string, format: 'csv' | 'pdf') => void
}
