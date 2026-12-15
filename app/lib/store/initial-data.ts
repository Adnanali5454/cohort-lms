// =============================================================================
// Initial Data - Sample data for development and demo purposes
// =============================================================================

import type {
  User,
  Course,
  Cohort,
  Session,
  Assignment,
  Submission,
  Announcement,
  Feedback,
  Placement,
  Notification,
  Organization,
  FeatureFlag,
  Integration,
} from "./types";

// =============================================================================
// Users
// =============================================================================

export const initialUsers: User[] = [
  {
    id: "user-1",
    name: "Kavitha Rao",
    email: "kavitha.rao@acme.example.com",
    role: "admin",
    status: "active",
    avatarUrl: null,
    createdAt: "2024-01-15T10:00:00Z",
    lastLogin: "2024-12-15T09:30:00Z",
    organizationId: "org-1",
  },
  {
    id: "user-2",
    name: "Rahul Mehta",
    email: "rahul.mehta@acme.example.com",
    role: "mentor",
    status: "active",
    avatarUrl: null,
    createdAt: "2024-02-01T10:00:00Z",
    lastLogin: "2024-12-14T14:20:00Z",
    organizationId: "org-1",
  },
  {
    id: "user-3",
    name: "Priya Sharma",
    email: "priya.sharma@example.com",
    role: "learner",
    status: "active",
    avatarUrl: null,
    createdAt: "2024-03-01T10:00:00Z",
    lastLogin: "2024-12-15T08:45:00Z",
    organizationId: "org-1",
  },
  {
    id: "user-4",
    name: "Amit Patel",
    email: "amit.patel@example.com",
    role: "learner",
    status: "active",
    avatarUrl: null,
    createdAt: "2024-03-05T10:00:00Z",
    lastLogin: "2024-12-14T16:30:00Z",
    organizationId: "org-1",
  },
  {
    id: "user-5",
    name: "Sneha Gupta",
    email: "sneha.gupta@example.com",
    role: "learner",
    status: "active",
    avatarUrl: null,
    createdAt: "2024-03-10T10:00:00Z",
    lastLogin: "2024-12-13T11:15:00Z",
    organizationId: "org-1",
  },
  {
    id: "user-6",
    name: "Vikram Singh",
    email: "vikram.singh@acme.example.com",
    role: "mentor",
    status: "active",
    avatarUrl: null,
    createdAt: "2024-02-15T10:00:00Z",
    lastLogin: "2024-12-15T07:00:00Z",
    organizationId: "org-1",
  },
  {
    id: "user-7",
    name: "Ananya Reddy",
    email: "ananya.reddy@example.com",
    role: "learner",
    status: "inactive",
    avatarUrl: null,
    createdAt: "2024-04-01T10:00:00Z",
    lastLogin: "2024-10-20T09:00:00Z",
    organizationId: "org-1",
  },
];

// =============================================================================
// Courses
// =============================================================================

export const initialCourses: Course[] = [
  {
    id: "course-1",
    title: "Full Stack Web Development",
    description: "Master modern web development with React, Node.js, and databases. Build production-ready applications from scratch.",
    duration: "12 weeks",
    type: "live",
    moduleCount: 24,
    assignmentCount: 12,
    assessmentCount: 4,
    certificateEnabled: true,
    status: "active",
    activeCohorts: 2,
    totalLearners: 45,
    createdAt: "2024-01-20T10:00:00Z",
  },
  {
    id: "course-2",
    title: "Data Science Fundamentals",
    description: "Learn Python, statistics, machine learning, and data visualization. From basics to advanced analytics.",
    duration: "10 weeks",
    type: "hybrid",
    moduleCount: 20,
    assignmentCount: 10,
    assessmentCount: 3,
    certificateEnabled: true,
    status: "active",
    activeCohorts: 1,
    totalLearners: 28,
    createdAt: "2024-02-10T10:00:00Z",
  },
  {
    id: "course-3",
    title: "UI/UX Design Masterclass",
    description: "Design beautiful, user-centered interfaces. Learn Figma, design systems, and user research methods.",
    duration: "8 weeks",
    type: "recorded",
    moduleCount: 16,
    assignmentCount: 8,
    assessmentCount: 2,
    certificateEnabled: true,
    status: "active",
    activeCohorts: 1,
    totalLearners: 32,
    createdAt: "2024-03-01T10:00:00Z",
  },
  {
    id: "course-4",
    title: "DevOps Engineering",
    description: "Master CI/CD, Docker, Kubernetes, and cloud infrastructure. Build scalable deployment pipelines.",
    duration: "8 weeks",
    type: "live",
    moduleCount: 16,
    assignmentCount: 8,
    assessmentCount: 2,
    certificateEnabled: true,
    status: "draft",
    activeCohorts: 0,
    totalLearners: 0,
    createdAt: "2024-11-01T10:00:00Z",
  },
];

// =============================================================================
// Cohorts
// =============================================================================

export const initialCohorts: Cohort[] = [
  {
    id: "cohort-1",
    name: "FSWD Batch 2024-A",
    courseId: "course-1",
    courseName: "Full Stack Web Development",
    mentorId: "user-2",
    mentorName: "Rahul Mehta",
    startDate: "2024-09-01",
    endDate: "2024-11-24",
    status: "active",
    learnerCount: 25,
    maxLearners: 30,
    averageProgress: 68,
    averageAttendance: 92,
  },
  {
    id: "cohort-2",
    name: "FSWD Batch 2024-B",
    courseId: "course-1",
    courseName: "Full Stack Web Development",
    mentorId: "user-6",
    mentorName: "Vikram Singh",
    startDate: "2024-10-15",
    endDate: "2025-01-07",
    status: "active",
    learnerCount: 20,
    maxLearners: 30,
    averageProgress: 35,
    averageAttendance: 88,
  },
  {
    id: "cohort-3",
    name: "Data Science Cohort 1",
    courseId: "course-2",
    courseName: "Data Science Fundamentals",
    mentorId: "user-2",
    mentorName: "Rahul Mehta",
    startDate: "2024-10-01",
    endDate: "2024-12-10",
    status: "active",
    learnerCount: 28,
    maxLearners: 35,
    averageProgress: 52,
    averageAttendance: 85,
  },
  {
    id: "cohort-4",
    name: "UI/UX Design Batch 1",
    courseId: "course-3",
    courseName: "UI/UX Design Masterclass",
    mentorId: "user-6",
    mentorName: "Vikram Singh",
    startDate: "2024-11-01",
    endDate: "2024-12-27",
    status: "active",
    learnerCount: 32,
    maxLearners: 40,
    averageProgress: 28,
    averageAttendance: 90,
  },
];

// =============================================================================
// Sessions
// =============================================================================

export const initialSessions: Session[] = [
  {
    id: "session-1",
    cohortId: "cohort-1",
    title: "React Hooks Deep Dive",
    description: "Advanced patterns with useEffect, useCallback, and custom hooks",
    scheduledAt: "2024-12-16T10:00:00Z",
    duration: "2 hours",
    meetingLink: "https://meet.google.com/abc-defg-hij",
    status: "scheduled",
    attendeeCount: null,
  },
  {
    id: "session-2",
    cohortId: "cohort-1",
    title: "Node.js Authentication",
    description: "Building secure authentication with JWT and OAuth",
    scheduledAt: "2024-12-18T10:00:00Z",
    duration: "2 hours",
    meetingLink: "https://meet.google.com/abc-defg-hij",
    status: "scheduled",
    attendeeCount: null,
  },
  {
    id: "session-3",
    cohortId: "cohort-1",
    title: "Database Design Principles",
    description: "Normalization, indexing, and query optimization",
    scheduledAt: "2024-12-14T10:00:00Z",
    duration: "2 hours",
    meetingLink: null,
    status: "completed",
    attendeeCount: 23,
  },
  {
    id: "session-4",
    cohortId: "cohort-3",
    title: "Introduction to Pandas",
    description: "Data manipulation and analysis with Pandas library",
    scheduledAt: "2024-12-17T14:00:00Z",
    duration: "1.5 hours",
    meetingLink: "https://meet.google.com/xyz-uvwx-rst",
    status: "scheduled",
    attendeeCount: null,
  },
];

// =============================================================================
// Assignments
// =============================================================================

export const initialAssignments: Assignment[] = [
  {
    id: "assignment-1",
    cohortId: "cohort-1",
    title: "Build a REST API",
    description: "Create a full CRUD API for a todo application using Express and MongoDB",
    dueDate: "2024-12-20",
    maxScore: 100,
    submissionType: "link",
    submissionsCount: 18,
    gradedCount: 12,
    createdAt: "2024-12-01T10:00:00Z",
  },
  {
    id: "assignment-2",
    cohortId: "cohort-1",
    title: "React Dashboard Component",
    description: "Build a reusable dashboard component with charts and data visualization",
    dueDate: "2024-12-25",
    maxScore: 100,
    submissionType: "link",
    submissionsCount: 5,
    gradedCount: 0,
    createdAt: "2024-12-10T10:00:00Z",
  },
  {
    id: "assignment-3",
    cohortId: "cohort-3",
    title: "Data Cleaning Project",
    description: "Clean and preprocess a real-world dataset using Pandas",
    dueDate: "2024-12-18",
    maxScore: 50,
    submissionType: "file",
    submissionsCount: 22,
    gradedCount: 18,
    createdAt: "2024-12-05T10:00:00Z",
  },
];

// =============================================================================
// Submissions
// =============================================================================

export const initialSubmissions: Submission[] = [
  {
    id: "submission-1",
    assignmentId: "assignment-1",
    assignmentTitle: "Build a REST API",
    learnerId: "user-3",
    learnerName: "Priya Sharma",
    submittedAt: "2024-12-15T14:30:00Z",
    submissionType: "link",
    submissionUrl: "https://github.com/priya/todo-api",
    status: "pending_review",
    score: null,
    feedback: null,
  },
  {
    id: "submission-2",
    assignmentId: "assignment-1",
    assignmentTitle: "Build a REST API",
    learnerId: "user-4",
    learnerName: "Amit Patel",
    submittedAt: "2024-12-14T16:45:00Z",
    submissionType: "link",
    submissionUrl: "https://github.com/amit/rest-api-project",
    status: "graded",
    score: 85,
    feedback: "Good implementation! Consider adding input validation and error handling middleware.",
  },
  {
    id: "submission-3",
    assignmentId: "assignment-1",
    assignmentTitle: "Build a REST API",
    learnerId: "user-5",
    learnerName: "Sneha Gupta",
    submittedAt: "2024-12-13T11:20:00Z",
    submissionType: "link",
    submissionUrl: "https://github.com/sneha/express-todo",
    status: "graded",
    score: 92,
    feedback: "Excellent work! Clean code structure and comprehensive test coverage.",
  },
];

// =============================================================================
// Announcements
// =============================================================================

export const initialAnnouncements: Announcement[] = [
  {
    id: "announcement-1",
    cohortId: "cohort-1",
    title: "Holiday Schedule Update",
    content: "Classes will be paused from December 24-26 for the holiday break. Regular schedule resumes on December 27.",
    authorId: "user-2",
    authorName: "Rahul Mehta",
    createdAt: "2024-12-10T09:00:00Z",
  },
  {
    id: "announcement-2",
    cohortId: "cohort-1",
    title: "Assignment Extension",
    content: "The REST API assignment deadline has been extended by 2 days. New deadline: December 22.",
    authorId: "user-2",
    authorName: "Rahul Mehta",
    createdAt: "2024-12-15T08:00:00Z",
  },
  {
    id: "announcement-3",
    cohortId: "cohort-3",
    title: "Guest Lecture Next Week",
    content: "We have a special guest lecture on Machine Learning in Production by a senior data scientist from Google.",
    authorId: "user-2",
    authorName: "Rahul Mehta",
    createdAt: "2024-12-12T10:00:00Z",
  },
];

// =============================================================================
// Feedback
// =============================================================================

export const initialFeedback: Feedback[] = [
  {
    id: "feedback-1",
    userId: "user-3",
    userName: "Priya Sharma",
    type: "course",
    courseId: "course-1",
    courseName: "Full Stack Web Development",
    rating: 5,
    npsScore: 9,
    comment: "Excellent course! The hands-on projects really helped me understand the concepts better.",
    createdAt: "2024-12-10T15:00:00Z",
  },
  {
    id: "feedback-2",
    userId: "user-4",
    userName: "Amit Patel",
    type: "session",
    sessionId: "session-3",
    sessionTitle: "Database Design Principles",
    rating: 4,
    npsScore: 8,
    comment: "Great session, would appreciate more examples on complex queries.",
    createdAt: "2024-12-14T12:00:00Z",
  },
];

// =============================================================================
// Placements
// =============================================================================

export const initialPlacements: Placement[] = [
  {
    id: "placement-1",
    userId: "user-3",
    userName: "Priya Sharma",
    courseId: "course-1",
    courseName: "Full Stack Web Development",
    cohortName: "FSWD Batch 2024-A",
    company: "TechCorp India",
    role: "Junior Full Stack Developer",
    ctc: 800000,
    placementDate: "2024-11-20",
    mentorNotes: "Strong problem-solving skills, excellent at React.",
  },
  {
    id: "placement-2",
    userId: "user-4",
    userName: "Amit Patel",
    courseId: "course-1",
    courseName: "Full Stack Web Development",
    cohortName: "FSWD Batch 2024-A",
    company: "StartupXYZ",
    role: "Software Engineer",
    ctc: 1000000,
    placementDate: "2024-11-25",
    mentorNotes: "Quick learner, great communication skills.",
  },
];

// =============================================================================
// Notifications
// =============================================================================

export const initialNotifications: Notification[] = [
  {
    id: "notification-1",
    userId: "user-2",
    type: "info",
    title: "New Submission",
    message: "Priya Sharma submitted the REST API assignment",
    read: false,
    createdAt: "2024-12-15T14:30:00Z",
    link: "/mentor/assignments/assignment-1",
  },
  {
    id: "notification-2",
    userId: "user-2",
    type: "warning",
    title: "Assignment Due Soon",
    message: "5 learners haven't submitted the React Dashboard assignment yet",
    read: false,
    createdAt: "2024-12-15T09:00:00Z",
    link: "/mentor/assignments/assignment-2",
  },
  {
    id: "notification-3",
    userId: "user-3",
    type: "success",
    title: "Assignment Graded",
    message: "Your REST API assignment has been graded: 85/100",
    read: true,
    createdAt: "2024-12-14T17:00:00Z",
    link: "/learner/assignments/assignment-1",
  },
];

// =============================================================================
// Organization
// =============================================================================

export const initialOrganization: Organization = {
  id: "org-1",
  name: "Acme Academy",
  slug: "acme-academy",
  logoUrl: null,
  primaryColor: "#0A0A0A",
  secondaryColor: "#737373",
  customDomain: null,
  createdAt: "2024-01-01T10:00:00Z",
};

// =============================================================================
// Feature Flags
// =============================================================================

export const initialFeatureFlags: FeatureFlag[] = [
  {
    id: "feature-1",
    name: "Live Sessions",
    description: "Enable live video sessions with Google Meet or Zoom integration",
    enabled: true,
    category: "modules",
  },
  {
    id: "feature-2",
    name: "Assignments",
    description: "Allow mentors to create and grade assignments",
    enabled: true,
    category: "modules",
  },
  {
    id: "feature-3",
    name: "Certificates",
    description: "Generate completion certificates for learners",
    enabled: true,
    category: "modules",
  },
  {
    id: "feature-4",
    name: "NPS Surveys",
    description: "Collect Net Promoter Score feedback from learners",
    enabled: true,
    category: "feedback",
  },
  {
    id: "feature-5",
    name: "Session Feedback",
    description: "Allow learners to rate individual sessions",
    enabled: false,
    category: "feedback",
  },
  {
    id: "feature-6",
    name: "Google Meet",
    description: "Integrate with Google Meet for live sessions",
    enabled: true,
    category: "integrations",
  },
  {
    id: "feature-7",
    name: "Slack Notifications",
    description: "Send notifications to Slack channels",
    enabled: false,
    category: "integrations",
  },
  {
    id: "feature-8",
    name: "AI Assistant",
    description: "Enable AI-powered learning assistant for learners",
    enabled: true,
    category: "advanced",
  },
  {
    id: "feature-9",
    name: "Placement Tracking",
    description: "Track and manage learner placements",
    enabled: true,
    category: "advanced",
  },
];

// =============================================================================
// Integrations
// =============================================================================

export const initialIntegrations: Integration[] = [
  {
    id: "integration-1",
    name: "Google Meet",
    type: "video_conferencing",
    description: "Host live sessions with Google Meet",
    status: "connected",
    connectedAt: "2024-06-15T10:00:00Z",
    accountEmail: "admin@acme.example.com",
  },
  {
    id: "integration-2",
    name: "Zoom",
    type: "video_conferencing",
    description: "Host live sessions with Zoom",
    status: "disconnected",
    connectedAt: null,
  },
  {
    id: "integration-3",
    name: "Google Drive",
    type: "storage",
    description: "Store and share course materials",
    status: "connected",
    connectedAt: "2024-06-15T10:30:00Z",
    accountEmail: "admin@acme.example.com",
  },
  {
    id: "integration-4",
    name: "Slack",
    type: "communication",
    description: "Send notifications to Slack channels",
    status: "disconnected",
    connectedAt: null,
  },
  {
    id: "integration-5",
    name: "SendGrid",
    type: "email",
    description: "Send transactional emails",
    status: "connected",
    connectedAt: "2024-06-20T14:00:00Z",
    accountEmail: "noreply@acme.example.com",
  },
];
