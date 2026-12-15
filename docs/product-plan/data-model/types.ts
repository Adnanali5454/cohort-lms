// =============================================================================
// Core Types
// =============================================================================

export type UserRole = 'learner' | 'mentor' | 'admin' | 'super_admin'
export type UserStatus = 'active' | 'inactive'
export type CohortStatus = 'upcoming' | 'active' | 'completed' | 'archived'
export type CourseStatus = 'draft' | 'active' | 'archived'
export type CourseType = 'live' | 'hybrid' | 'recorded'
export type ContentType = 'video' | 'pdf' | 'link'
export type SessionStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled' | 'requested' | 'rejected' | 'postponed'
export type SubmissionStatus = 'pending_review' | 'graded'
export type AssignmentStatus = 'not_started' | 'pending' | 'submitted' | 'graded'
export type AssessmentStatus = 'not_started' | 'in_progress' | 'completed'
export type LearnerStatus = 'ahead' | 'on_track' | 'at_risk'
export type IntegrationType = 'video_conferencing' | 'storage' | 'communication' | 'email'
export type IntegrationStatus = 'connected' | 'disconnected' | 'error'
export type BillingPlan = 'Starter' | 'Professional' | 'Enterprise'
export type BillingStatus = 'active' | 'past_due' | 'cancelled'
export type BillingCycle = 'monthly' | 'yearly'
export type FeedbackType = 'course' | 'session'
export type FeatureCategory = 'modules' | 'feedback' | 'integrations' | 'advanced'
export type QuestionCategory = 'progress' | 'content' | 'schedule' | 'assignments' | 'general'
export type MessageRole = 'user' | 'assistant'

// =============================================================================
// Organization & User
// =============================================================================

export interface Organization {
  id: string
  name: string
  slug: string
  createdAt: string
}

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  status?: UserStatus
  avatarUrl?: string | null
  createdAt?: string
  lastLogin?: string | null
}

// =============================================================================
// Course & Content
// =============================================================================

export interface Course {
  id: string
  title: string
  description: string
  duration: string
  type?: CourseType
  moduleCount?: number
  assignmentCount?: number
  assessmentCount?: number
  certificateEnabled: boolean
  status?: CourseStatus
  activeCohorts?: number
  totalLearners?: number
  createdAt?: string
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

export interface Content {
  id: string
  title: string
  type: ContentType
  duration?: string
  isCompleted: boolean
  isLocked?: boolean
  videoUrl?: string
  pdfUrl?: string
  externalUrl?: string
}

// =============================================================================
// Cohort & Session
// =============================================================================

export interface Cohort {
  id: string
  name: string
  courseId?: string
  courseName?: string
  mentorId?: string
  mentorName?: string
  startDate: string
  endDate: string
  status: CohortStatus
  learnerCount?: number
  maxLearners?: number
  averageProgress?: number
  averageAttendance?: number
  pendingSubmissions?: number
}

export interface LiveSession {
  id: string
  title: string
  scheduledAt: string
  duration?: string
  meetingLink?: string | null
  mentorName?: string
  status?: SessionStatus
  attended?: boolean
  attendeeCount?: number | null
}

export interface AttendanceRecord {
  learnerId: string
  learnerName: string
  attended: boolean
}

// =============================================================================
// Assignment & Assessment
// =============================================================================

export interface Assignment {
  id: string
  title: string
  description?: string
  dueDate: string
  submissionType: 'file' | 'link'
  maxScore: number
  status: AssignmentStatus
  score?: number
  feedback?: string
}

export interface Assessment {
  id: string
  title: string
  description?: string
  duration: string
  questionCount: number
  status: AssessmentStatus
  score?: number
  maxScore?: number
  completedAt?: string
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
  status: SubmissionStatus
  score: number | null
  feedback: string | null
}

// =============================================================================
// Progress & Certificate
// =============================================================================

export interface Progress {
  completionPercentage: number
  attendancePercentage: number
  assignmentsCompleted: number
  assignmentsTotal: number
  assessmentAverage: number
  lastActivityDate: string
}

export interface Certificate {
  id: string
  courseTitle: string
  learnerName: string
  completedAt: string
  certificateUrl: string
}

// =============================================================================
// Feedback & Placement
// =============================================================================

export interface Feedback {
  id: string
  userId: string
  userName: string
  type: FeedbackType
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

// =============================================================================
// Announcement
// =============================================================================

export interface Announcement {
  id: string
  cohortId?: string
  title: string
  content: string
  authorName?: string
  createdAt: string
  isRead?: boolean
}

// =============================================================================
// Organization Settings
// =============================================================================

export interface Branding {
  logoUrl: string | null
  logoAlt: string
  primaryColor: string
  secondaryColor: string
  customDomain: string | null
  faviconUrl: string | null
}

export interface CertificateTemplate {
  enabled: boolean
  title: string
  subtitle: string
  bodyTemplate: string
  signatureName: string
  signatureTitle: string
  showCompletionDate: boolean
  showCertificateId: boolean
  backgroundColor: string
  textColor: string
  accentColor: string
  borderStyle: 'none' | 'simple' | 'classic' | 'modern'
}

export interface IntegrationConfig {
  accountEmail?: string
  workspaceId?: string
  channelId?: string
}

export interface Integration {
  id: string
  name: string
  type: IntegrationType
  description: string
  iconUrl: string
  status: IntegrationStatus
  connectedAt: string | null
  connectedBy: string | null
  config: IntegrationConfig | null
}

export interface FeatureFlag {
  id: string
  name: string
  description: string
  enabled: boolean
  category: FeatureCategory
}

export interface Billing {
  plan: BillingPlan
  status: BillingStatus
  learnerLimit: number
  currentLearners: number
  mentorLimit: number
  currentMentors: number
  billingCycle: BillingCycle
  nextBillingDate: string
  monthlyPrice: number
  currency: string
}

// =============================================================================
// AI Assistant
// =============================================================================

export interface AIContext {
  courseName: string
  cohortName: string
  currentModule: string
  progress: number
  pendingAssignments: number
  upcomingSession: string | null
}

export interface Conversation {
  id: string
  title: string
  preview?: string
  createdAt: string
  messageCount?: number
}

export interface Message {
  id: string
  conversationId: string
  role: MessageRole
  content: string
  createdAt: string
}

export interface SuggestedQuestion {
  id: string
  text: string
  category: QuestionCategory
}

// =============================================================================
// Learner (Mentor View)
// =============================================================================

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
  status: LearnerStatus
}

// =============================================================================
// Analytics & Reports
// =============================================================================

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

export interface Reports {
  overview: ReportOverview
  completionMetrics: CompletionMetrics
  monthlyEnrollments: Array<{ month: string; count: number }>
  placementsByMonth: Array<{ month: string; count: number }>
}
