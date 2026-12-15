import * as dotenv from 'dotenv'
dotenv.config()
import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:5432/lms_tech'
const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Seeding database...')

  // Clear existing data
  await prisma.notification.deleteMany()
  await prisma.feedback.deleteMany()
  await prisma.placement.deleteMany()
  await prisma.submission.deleteMany()
  await prisma.assignment.deleteMany()
  await prisma.attendanceRecord.deleteMany()
  await prisma.liveSession.deleteMany()
  await prisma.announcement.deleteMany()
  await prisma.cohortLearner.deleteMany()
  await prisma.cohort.deleteMany()
  await prisma.content.deleteMany()
  await prisma.module.deleteMany()
  await prisma.course.deleteMany()
  await prisma.featureFlag.deleteMany()
  await prisma.integration.deleteMany()
  await prisma.account.deleteMany()
  await prisma.session.deleteMany()
  await prisma.user.deleteMany()
  await prisma.organization.deleteMany()

  // Hash password for demo accounts
  const hashedPassword = await bcrypt.hash('demo123!', 12)

  // ========================================
  // CREATE SUPER ADMIN (No organization)
  // ========================================
  const superAdmin = await prisma.user.create({
    data: {
      email: 'superadmin@example.com',
      name: 'Super Admin',
      password: hashedPassword,
      role: 'super_admin',
      status: 'active',
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=superadmin',
    },
  })
  console.log('✅ Created super admin:', superAdmin.email)

  // ========================================
  // CREATE ORGANIZATION: Acme Academy
  // ========================================
  const acmeOrg = await prisma.organization.create({
    data: {
      name: 'Acme Academy',
      slug: 'acme-academy',
      logoUrl: 'https://api.dicebear.com/7.x/identicon/svg?seed=acme',
      primaryColor: '#6366f1',
      secondaryColor: '#8b5cf6',
    },
  })
  console.log('✅ Created organization:', acmeOrg.name)

  // ========================================
  // CREATE USERS FOR ACME ACADEMY
  // ========================================

  // Admin
  const admin = await prisma.user.create({
    data: {
      email: 'kavitha.rao@acme.example.com',
      name: 'Kavitha Rao',
      password: hashedPassword,
      role: 'admin',
      status: 'active',
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=kavitha',
      organizationId: acmeOrg.id,
    },
  })
  console.log('✅ Created admin:', admin.email)

  // Mentors
  const mentor1 = await prisma.user.create({
    data: {
      email: 'rahul.mehta@acme.example.com',
      name: 'Rahul Mehta',
      password: hashedPassword,
      role: 'mentor',
      status: 'active',
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=rahul',
      organizationId: acmeOrg.id,
    },
  })

  const mentor2 = await prisma.user.create({
    data: {
      email: 'sneha.patel@acme.example.com',
      name: 'Sneha Patel',
      password: hashedPassword,
      role: 'mentor',
      status: 'active',
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=sneha',
      organizationId: acmeOrg.id,
    },
  })
  console.log('✅ Created mentors:', mentor1.email, mentor2.email)

  // Learners
  const learner1 = await prisma.user.create({
    data: {
      email: 'priya.sharma@example.com',
      name: 'Priya Sharma',
      password: hashedPassword,
      role: 'learner',
      status: 'active',
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=priya',
      organizationId: acmeOrg.id,
    },
  })

  const learner2 = await prisma.user.create({
    data: {
      email: 'amit.kumar@example.com',
      name: 'Amit Kumar',
      password: hashedPassword,
      role: 'learner',
      status: 'active',
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=amit',
      organizationId: acmeOrg.id,
    },
  })

  const learner3 = await prisma.user.create({
    data: {
      email: 'neha.gupta@example.com',
      name: 'Neha Gupta',
      password: hashedPassword,
      role: 'learner',
      status: 'active',
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=neha',
      organizationId: acmeOrg.id,
    },
  })

  const learner4 = await prisma.user.create({
    data: {
      email: 'vikram.singh@example.com',
      name: 'Vikram Singh',
      password: hashedPassword,
      role: 'learner',
      status: 'active',
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=vikram',
      organizationId: acmeOrg.id,
    },
  })
  console.log('✅ Created learners')

  // ========================================
  // CREATE COURSES
  // ========================================
  const course1 = await prisma.course.create({
    data: {
      title: 'Full Stack Web Development',
      description: 'Learn to build modern web applications with React, Node.js, and PostgreSQL',
      duration: '16 weeks',
      type: 'live',
      status: 'active',
      moduleCount: 8,
      assignmentCount: 16,
      activeCohorts: 2,
      totalLearners: 45,
      completionRate: 78,
      avgRating: 4.7,
      organizationId: acmeOrg.id,
    },
  })

  const course2 = await prisma.course.create({
    data: {
      title: 'Data Science & Machine Learning',
      description: 'Master data analysis, visualization, and machine learning with Python',
      duration: '20 weeks',
      type: 'hybrid',
      status: 'active',
      moduleCount: 10,
      assignmentCount: 20,
      activeCohorts: 1,
      totalLearners: 30,
      completionRate: 82,
      avgRating: 4.8,
      organizationId: acmeOrg.id,
    },
  })

  const course3 = await prisma.course.create({
    data: {
      title: 'UI/UX Design Fundamentals',
      description: 'Learn design thinking, wireframing, and prototyping with Figma',
      duration: '12 weeks',
      type: 'live',
      status: 'active',
      moduleCount: 6,
      assignmentCount: 12,
      activeCohorts: 1,
      totalLearners: 25,
      completionRate: 85,
      avgRating: 4.6,
      organizationId: acmeOrg.id,
    },
  })

  const course4 = await prisma.course.create({
    data: {
      title: 'DevOps & Cloud Engineering',
      description: 'Master CI/CD, Docker, Kubernetes, and AWS/GCP cloud services',
      duration: '14 weeks',
      type: 'hybrid',
      status: 'draft',
      moduleCount: 7,
      assignmentCount: 14,
      activeCohorts: 0,
      totalLearners: 0,
      completionRate: 0,
      avgRating: 0,
      organizationId: acmeOrg.id,
    },
  })
  console.log('✅ Created courses')

  // ========================================
  // CREATE MODULES FOR COURSE 1
  // ========================================
  const modules = await Promise.all([
    prisma.module.create({
      data: {
        courseId: course1.id,
        title: 'Introduction to Web Development',
        description: 'Understanding the web, browsers, and development tools',
        order: 1,
        duration: '2 weeks',
      },
    }),
    prisma.module.create({
      data: {
        courseId: course1.id,
        title: 'HTML & CSS Fundamentals',
        description: 'Building blocks of web pages',
        order: 2,
        duration: '2 weeks',
      },
    }),
    prisma.module.create({
      data: {
        courseId: course1.id,
        title: 'JavaScript Essentials',
        description: 'Programming fundamentals with JavaScript',
        order: 3,
        duration: '3 weeks',
      },
    }),
    prisma.module.create({
      data: {
        courseId: course1.id,
        title: 'React Framework',
        description: 'Building modern UIs with React',
        order: 4,
        duration: '3 weeks',
      },
    }),
  ])
  console.log('✅ Created modules')

  // ========================================
  // CREATE COHORTS
  // ========================================
  const cohort1 = await prisma.cohort.create({
    data: {
      name: 'FSWD Batch 2024-A',
      courseId: course1.id,
      mentorId: mentor1.id,
      startDate: new Date('2024-01-15'),
      endDate: new Date('2024-05-15'),
      status: 'active',
      learnerCount: 25,
      avgProgress: 65,
      avgScore: 78,
      completionRate: 72,
      attendanceRate: 88,
      activeLearnersCount: 22,
      atRiskLearnersCount: 3,
      organizationId: acmeOrg.id,
    },
  })

  const cohort2 = await prisma.cohort.create({
    data: {
      name: 'FSWD Batch 2024-B',
      courseId: course1.id,
      mentorId: mentor1.id,
      startDate: new Date('2024-03-01'),
      endDate: new Date('2024-07-01'),
      status: 'upcoming',
      learnerCount: 20,
      avgProgress: 0,
      avgScore: 0,
      completionRate: 0,
      attendanceRate: 0,
      activeLearnersCount: 0,
      atRiskLearnersCount: 0,
      organizationId: acmeOrg.id,
    },
  })

  const cohort3 = await prisma.cohort.create({
    data: {
      name: 'Data Science Batch 2024',
      courseId: course2.id,
      mentorId: mentor2.id,
      startDate: new Date('2024-02-01'),
      endDate: new Date('2024-07-01'),
      status: 'active',
      learnerCount: 30,
      avgProgress: 45,
      avgScore: 82,
      completionRate: 40,
      attendanceRate: 92,
      activeLearnersCount: 28,
      atRiskLearnersCount: 2,
      organizationId: acmeOrg.id,
    },
  })

  const cohort4 = await prisma.cohort.create({
    data: {
      name: 'UI/UX Design Batch 2023',
      courseId: course3.id,
      mentorId: mentor2.id,
      startDate: new Date('2023-09-01'),
      endDate: new Date('2023-12-01'),
      status: 'completed',
      learnerCount: 25,
      avgProgress: 100,
      avgScore: 85,
      completionRate: 92,
      attendanceRate: 90,
      activeLearnersCount: 0,
      atRiskLearnersCount: 0,
      organizationId: acmeOrg.id,
    },
  })
  console.log('✅ Created cohorts')

  // ========================================
  // ENROLL LEARNERS IN COHORTS
  // ========================================
  await prisma.cohortLearner.createMany({
    data: [
      { cohortId: cohort1.id, learnerId: learner1.id, progress: 75, score: 82, status: 'ahead' },
      { cohortId: cohort1.id, learnerId: learner2.id, progress: 60, score: 75, status: 'on_track' },
      { cohortId: cohort1.id, learnerId: learner3.id, progress: 45, score: 68, status: 'at_risk' },
      { cohortId: cohort3.id, learnerId: learner4.id, progress: 50, score: 80, status: 'on_track' },
    ],
  })
  console.log('✅ Enrolled learners in cohorts')

  // ========================================
  // CREATE LIVE SESSIONS
  // ========================================
  const session1 = await prisma.liveSession.create({
    data: {
      cohortId: cohort1.id,
      title: 'React Hooks Deep Dive',
      description: 'Understanding useState, useEffect, and custom hooks',
      scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
      duration: 90,
      meetingLink: 'https://meet.google.com/abc-defg-hij',
      status: 'scheduled',
      attendeeCount: 0,
    },
  })

  await prisma.liveSession.create({
    data: {
      cohortId: cohort1.id,
      title: 'State Management with Redux',
      description: 'Managing application state with Redux Toolkit',
      scheduledAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
      duration: 120,
      meetingLink: 'https://meet.google.com/xyz-uvwx-yzw',
      status: 'scheduled',
      attendeeCount: 0,
    },
  })

  await prisma.liveSession.create({
    data: {
      cohortId: cohort3.id,
      title: 'Pandas Data Manipulation',
      description: 'Advanced data manipulation with pandas library',
      scheduledAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      duration: 90,
      meetingLink: 'https://zoom.us/j/123456789',
      status: 'scheduled',
      attendeeCount: 0,
    },
  })

  await prisma.liveSession.create({
    data: {
      cohortId: cohort1.id,
      title: 'JavaScript Fundamentals Review',
      description: 'Review session for JavaScript basics',
      scheduledAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
      duration: 60,
      meetingLink: 'https://meet.google.com/past-session',
      recordingUrl: 'https://drive.google.com/recording/js-review',
      status: 'completed',
      attendeeCount: 22,
    },
  })
  console.log('✅ Created live sessions')

  // ========================================
  // CREATE ASSIGNMENTS
  // ========================================
  const assignment1 = await prisma.assignment.create({
    data: {
      cohortId: cohort1.id,
      title: 'Build a Todo App with React',
      description: 'Create a fully functional todo application using React with CRUD operations',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      maxScore: 100,
      submissionType: 'link',
      submissionsCount: 2,
      gradedCount: 1,
    },
  })

  const assignment2 = await prisma.assignment.create({
    data: {
      cohortId: cohort1.id,
      title: 'REST API Design Document',
      description: 'Design a RESTful API for an e-commerce platform',
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      maxScore: 50,
      submissionType: 'file',
      submissionsCount: 0,
      gradedCount: 0,
    },
  })

  await prisma.assignment.create({
    data: {
      cohortId: cohort3.id,
      title: 'Exploratory Data Analysis Project',
      description: 'Perform EDA on the provided dataset and present findings',
      dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      maxScore: 100,
      submissionType: 'file',
      submissionsCount: 1,
      gradedCount: 0,
    },
  })
  console.log('✅ Created assignments')

  // ========================================
  // CREATE SUBMISSIONS
  // ========================================
  await prisma.submission.create({
    data: {
      assignmentId: assignment1.id,
      learnerId: learner1.id,
      content: 'https://github.com/priya/react-todo-app',
      submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      status: 'graded',
      score: 92,
      feedback: 'Excellent work! Great component structure and clean code.',
      gradedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      gradedBy: mentor1.id,
    },
  })

  await prisma.submission.create({
    data: {
      assignmentId: assignment1.id,
      learnerId: learner2.id,
      content: 'https://github.com/amit/todo-react',
      submittedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      status: 'pending_review',
    },
  })

  await prisma.submission.create({
    data: {
      assignmentId: assignment1.id,
      learnerId: learner3.id,
      content: 'https://github.com/neha/react-todo',
      submittedAt: new Date(),
      status: 'pending_review',
    },
  })
  console.log('✅ Created submissions')

  // ========================================
  // CREATE ANNOUNCEMENTS
  // ========================================
  await prisma.announcement.create({
    data: {
      cohortId: cohort1.id,
      organizationId: acmeOrg.id,
      title: 'Holiday Schedule Update',
      content: 'Please note that there will be no live sessions during the upcoming holiday week. Self-paced learning materials are available.',
      authorId: mentor1.id,
      isPinned: true,
    },
  })

  await prisma.announcement.create({
    data: {
      cohortId: cohort1.id,
      organizationId: acmeOrg.id,
      title: 'New Learning Resources Added',
      content: 'Check out the new React documentation links and practice exercises added to the resources section.',
      authorId: mentor1.id,
    },
  })

  await prisma.announcement.create({
    data: {
      organizationId: acmeOrg.id,
      title: 'Platform Maintenance',
      content: 'The platform will undergo maintenance on Sunday from 2 AM to 6 AM IST. Please save your work before this time.',
      authorId: admin.id,
      isPinned: true,
    },
  })
  console.log('✅ Created announcements')

  // ========================================
  // CREATE FEEDBACK
  // ========================================
  await prisma.feedback.createMany({
    data: [
      {
        userId: learner1.id,
        type: 'course',
        targetId: course1.id,
        rating: 5,
        npsScore: 9,
        comment: 'Excellent course structure and mentorship!',
      },
      {
        userId: learner2.id,
        type: 'session',
        targetId: session1.id,
        rating: 4,
        comment: 'Very informative session, would love more examples.',
      },
    ],
  })
  console.log('✅ Created feedback')

  // ========================================
  // CREATE PLACEMENTS
  // ========================================
  await prisma.placement.createMany({
    data: [
      {
        userId: learner1.id,
        courseId: course3.id,
        cohortName: 'UI/UX Design Batch 2023',
        company: 'Flipkart',
        role: 'UI Designer',
        ctc: '₹12 LPA',
        placementDate: new Date('2023-12-15'),
      },
      {
        userId: learner4.id,
        courseId: course1.id,
        cohortName: 'FSWD Batch 2023',
        company: 'Infosys',
        role: 'Full Stack Developer',
        ctc: '₹8 LPA',
        placementDate: new Date('2023-11-20'),
      },
    ],
  })
  console.log('✅ Created placements')

  // ========================================
  // CREATE NOTIFICATIONS
  // ========================================
  await prisma.notification.createMany({
    data: [
      {
        userId: learner1.id,
        type: 'assignment',
        title: 'Assignment Due Soon',
        message: 'Your assignment "Build a Todo App with React" is due in 7 days.',
        read: false,
      },
      {
        userId: learner1.id,
        type: 'grade',
        title: 'Assignment Graded',
        message: 'Your submission for "JavaScript Quiz" has been graded. Score: 92/100',
        read: true,
      },
      {
        userId: learner2.id,
        type: 'session',
        title: 'Upcoming Live Session',
        message: 'React Hooks Deep Dive session starts in 2 days.',
        read: false,
      },
      {
        userId: mentor1.id,
        type: 'assignment',
        title: 'New Submission',
        message: 'Neha Gupta submitted "Build a Todo App with React".',
        read: false,
      },
    ],
  })
  console.log('✅ Created notifications')

  // ========================================
  // CREATE FEATURE FLAGS
  // ========================================
  await prisma.featureFlag.createMany({
    data: [
      { organizationId: acmeOrg.id, name: 'ai_assistant', description: 'AI-powered learning assistant', enabled: true, category: 'advanced' },
      { organizationId: acmeOrg.id, name: 'video_recordings', description: 'Session recording and playback', enabled: true, category: 'modules' },
      { organizationId: acmeOrg.id, name: 'gamification', description: 'Badges, points, and leaderboards', enabled: false, category: 'advanced' },
      { organizationId: acmeOrg.id, name: 'peer_reviews', description: 'Peer review for assignments', enabled: true, category: 'feedback' },
      { organizationId: acmeOrg.id, name: 'slack_integration', description: 'Slack notifications', enabled: true, category: 'integrations' },
      { organizationId: acmeOrg.id, name: 'zoom_integration', description: 'Zoom meeting integration', enabled: true, category: 'integrations' },
      { organizationId: acmeOrg.id, name: 'custom_certificates', description: 'Custom certificate templates', enabled: false, category: 'advanced' },
      { organizationId: acmeOrg.id, name: 'nps_surveys', description: 'NPS feedback surveys', enabled: true, category: 'feedback' },
      { organizationId: acmeOrg.id, name: 'advanced_analytics', description: 'Detailed analytics dashboard', enabled: true, category: 'advanced' },
    ],
  })
  console.log('✅ Created feature flags')

  // ========================================
  // CREATE INTEGRATIONS
  // ========================================
  await prisma.integration.createMany({
    data: [
      {
        organizationId: acmeOrg.id,
        name: 'Google Meet',
        type: 'video_conferencing',
        description: 'Video conferencing for live sessions',
        status: 'connected',
        accountEmail: 'admin@acme.example.com',
        connectedAt: new Date('2024-01-01'),
      },
      {
        organizationId: acmeOrg.id,
        name: 'Zoom',
        type: 'video_conferencing',
        description: 'Alternative video conferencing',
        status: 'connected',
        accountEmail: 'admin@acme.example.com',
        connectedAt: new Date('2024-01-05'),
      },
      {
        organizationId: acmeOrg.id,
        name: 'Google Drive',
        type: 'storage',
        description: 'Cloud storage for course materials',
        status: 'connected',
        accountEmail: 'admin@acme.example.com',
        connectedAt: new Date('2024-01-01'),
      },
      {
        organizationId: acmeOrg.id,
        name: 'Slack',
        type: 'communication',
        description: 'Team communication and notifications',
        status: 'connected',
        accountEmail: 'admin@acme.example.com',
        connectedAt: new Date('2024-01-10'),
      },
      {
        organizationId: acmeOrg.id,
        name: 'SendGrid',
        type: 'email',
        description: 'Email notifications and campaigns',
        status: 'disconnected',
      },
    ],
  })
  console.log('✅ Created integrations')

  // ========================================
  // CREATE SECOND ORGANIZATION (for testing)
  // ========================================
  const techOrg = await prisma.organization.create({
    data: {
      name: 'TechSkills Institute',
      slug: 'techskills',
      logoUrl: 'https://api.dicebear.com/7.x/identicon/svg?seed=techskills',
      primaryColor: '#10b981',
      secondaryColor: '#059669',
    },
  })

  await prisma.user.create({
    data: {
      email: 'admin@techskills.example.com',
      name: 'Tech Admin',
      password: hashedPassword,
      role: 'admin',
      status: 'active',
      organizationId: techOrg.id,
    },
  })
  console.log('✅ Created second organization: TechSkills Institute')

  console.log('')
  console.log('🎉 Database seeded successfully!')
  console.log('')
  console.log('Demo accounts:')
  console.log('─────────────────────────────────────────────')
  console.log('Super Admin: superadmin@example.com / demo123!')
  console.log('Admin:       kavitha.rao@acme.example.com / demo123! (org: acme-academy)')
  console.log('Mentor:      rahul.mehta@acme.example.com / demo123! (org: acme-academy)')
  console.log('Learner:     priya.sharma@example.com / demo123! (org: acme-academy)')
  console.log('─────────────────────────────────────────────')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
