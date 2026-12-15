import * as dotenv from 'dotenv'
dotenv.config()
import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:5432/lms_tech'
console.log('Using database URL:', connectionString)
const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

const DUMMY_ASSIGNMENTS = [
  {
    title: 'Git & GitHub Collaboration Workflow',
    description: 'Learn branching, merging, resolve merge conflicts, and collaborate using pull requests.',
    createdAtOffsetDays: -20,
    dueDateOffsetDays: -10,
    maxScore: 50,
    submissionType: 'link',
    submissionsCount: 4,
    gradedCount: 3,
  },
  {
    title: 'CSS Grid Layout Challenge',
    description: 'Build a complex responsive newspaper layout using CSS Grid only.',
    createdAtOffsetDays: -19,
    dueDateOffsetDays: -8,
    maxScore: 50,
    submissionType: 'file',
    submissionsCount: 3,
    gradedCount: 2,
  },
  {
    title: 'Portfolio Website Design',
    description: 'Create a fully responsive portfolio page showcasing your current work.',
    createdAtOffsetDays: -18,
    dueDateOffsetDays: -5,
    maxScore: 100,
    submissionType: 'link',
    submissionsCount: 2,
    gradedCount: 1,
  },
  {
    title: 'JavaScript Functional Programming Exercises',
    description: 'Solve challenges using array methods (map, filter, reduce) and pure functions.',
    createdAtOffsetDays: -17,
    dueDateOffsetDays: -3,
    maxScore: 50,
    submissionType: 'file',
    submissionsCount: 4,
    gradedCount: 4,
  },
  {
    title: 'Asynchronous API Fetching with Promise.all',
    description: 'Fetch data concurrently from multiple endpoints and handle errors properly.',
    createdAtOffsetDays: -16,
    dueDateOffsetDays: -1,
    maxScore: 100,
    submissionType: 'link',
    submissionsCount: 3,
    gradedCount: 1,
  },
  {
    title: 'Vanilla JS Router & SPA',
    description: 'Build a client-side router in vanilla JS without using any external routing library.',
    createdAtOffsetDays: -14,
    dueDateOffsetDays: 2,
    maxScore: 100,
    submissionType: 'file',
    submissionsCount: 1,
    gradedCount: 0,
  },
  {
    title: 'React State & Props Counter App',
    description: 'Implement a deep nested component structure sharing state down and events up.',
    createdAtOffsetDays: -13,
    dueDateOffsetDays: 4,
    maxScore: 50,
    submissionType: 'link',
    submissionsCount: 2,
    gradedCount: 2,
  },
  {
    title: 'Custom React Hooks for Form Validation',
    description: 'Create a reusable useForm hook handling values, errors, touch state, and submit handlers.',
    createdAtOffsetDays: -12,
    dueDateOffsetDays: 6,
    maxScore: 100,
    submissionType: 'file',
    submissionsCount: 0,
    gradedCount: 0,
  },
  {
    title: 'React Context API Shopping Cart',
    description: 'Build a shopping cart using Context API and useReducer hook.',
    createdAtOffsetDays: -11,
    dueDateOffsetDays: 8,
    maxScore: 100,
    submissionType: 'link',
    submissionsCount: 0,
    gradedCount: 0,
  },
  {
    title: 'Tailwind CSS Dashboard Component',
    description: 'Recreate a beautiful grid-based admin dashboard layout with Tailwind CSS.',
    createdAtOffsetDays: -10,
    dueDateOffsetDays: 10,
    maxScore: 50,
    submissionType: 'file',
    submissionsCount: 0,
    gradedCount: 0,
  },
  {
    title: 'Node.js Custom Event Emitter',
    description: 'Build a class extending EventEmitter to orchestrate logs and file writes.',
    createdAtOffsetDays: -9,
    dueDateOffsetDays: 12,
    maxScore: 50,
    submissionType: 'file',
    submissionsCount: 0,
    gradedCount: 0,
  },
  {
    title: 'Express.js Custom Logger Middleware',
    description: 'Write a middleware that logs request method, duration, and response status to a file.',
    createdAtOffsetDays: -8,
    dueDateOffsetDays: 14,
    maxScore: 50,
    submissionType: 'link',
    submissionsCount: 0,
    gradedCount: 0,
  },
  {
    title: 'RESTful API with MVC Pattern',
    description: 'Structure a Node/Express API with router, controller, model, and service layers.',
    createdAtOffsetDays: -7,
    dueDateOffsetDays: 16,
    maxScore: 100,
    submissionType: 'file',
    submissionsCount: 0,
    gradedCount: 0,
  },
  {
    title: 'PostgreSQL Joins & Subqueries',
    description: 'Write complex SQL queries combining learners, submissions, and grades.',
    createdAtOffsetDays: -6,
    dueDateOffsetDays: 18,
    maxScore: 50,
    submissionType: 'file',
    submissionsCount: 0,
    gradedCount: 0,
  },
  {
    title: 'Prisma ORM Relations Setup',
    description: 'Design one-to-many and many-to-many schemas in prisma and query relational data.',
    createdAtOffsetDays: -5,
    dueDateOffsetDays: 20,
    maxScore: 100,
    submissionType: 'link',
    submissionsCount: 0,
    gradedCount: 0,
  },
  {
    title: 'User JWT Authentication & Refresh Tokens',
    description: 'Implement access token verification and secure HTTP-only cookie refresh flows.',
    createdAtOffsetDays: -4,
    dueDateOffsetDays: 22,
    maxScore: 100,
    submissionType: 'file',
    submissionsCount: 0,
    gradedCount: 0,
  },
  {
    title: 'Next.js Static Site Generation vs SSR',
    description: 'Analyze caching and rendering speeds between getStaticProps and getServerSideProps.',
    createdAtOffsetDays: -3,
    dueDateOffsetDays: 24,
    maxScore: 50,
    submissionType: 'link',
    submissionsCount: 0,
    gradedCount: 0,
  },
  {
    title: 'Next.js Server Actions with Database',
    description: 'Implement optimistic UI updates and server actions for immediate feedback.',
    createdAtOffsetDays: -2,
    dueDateOffsetDays: 26,
    maxScore: 100,
    submissionType: 'file',
    submissionsCount: 0,
    gradedCount: 0,
  },
  {
    title: 'Dockerizing Next.js app with multi-stage build',
    description: 'Configure a minimal Dockerfile size using multi-stage builds and run it locally.',
    createdAtOffsetDays: -1,
    dueDateOffsetDays: 28,
    maxScore: 50,
    submissionType: 'link',
    submissionsCount: 0,
    gradedCount: 0,
  },
  {
    title: 'CI/CD Pipeline with GitHub Actions',
    description: 'Define a pipeline running tests, formatting checks, and building next app on pull request.',
    createdAtOffsetDays: 0,
    dueDateOffsetDays: 30,
    maxScore: 100,
    submissionType: 'file',
    submissionsCount: 0,
    gradedCount: 0,
  },
]

async function main() {
  console.log('🌱 Starting additional assignment seeding...')

  // 1. Find the target cohort
  const cohortName = 'FSWD Batch 2024-A'
  const cohort = await prisma.cohort.findFirst({
    where: { name: cohortName },
  })

  if (!cohort) {
    console.error(`❌ Error: Cohort "${cohortName}" not found in database. Please run the base seed first.`)
    process.exit(1)
  }
  console.log(`✅ Found cohort: ${cohort.name} (ID: ${cohort.id})`)

  const now = new Date()

  // 2. Insert assignments
  let createdCount = 0
  for (const item of DUMMY_ASSIGNMENTS) {
    // Check if assignment with same title already exists in this cohort to make it idempotent
    const existing = await prisma.assignment.findFirst({
      where: {
        cohortId: cohort.id,
        title: item.title,
      },
    })

    if (existing) {
      console.log(`- Assignment "${item.title}" already exists, skipping.`)
      continue
    }

    const createdAt = new Date(now.getTime() + item.createdAtOffsetDays * 24 * 60 * 60 * 1000)
    const dueDate = new Date(now.getTime() + item.dueDateOffsetDays * 24 * 60 * 60 * 1000)

    await prisma.assignment.create({
      data: {
        cohortId: cohort.id,
        courseId: cohort.courseId,
        title: item.title,
        description: item.description,
        dueDate: dueDate,
        createdAt: createdAt,
        maxScore: item.maxScore,
        submissionType: item.submissionType,
        submissionsCount: item.submissionsCount,
        gradedCount: item.gradedCount,
      },
    })
    console.log(`+ Created assignment: "${item.title}" (Created: ${createdAt.toISOString().slice(0, 10)}, Due: ${dueDate.toISOString().slice(0, 10)})`)
    createdCount++
  }

  console.log(`🎉 Success! Seeded ${createdCount} new assignments into "${cohortName}".`)
}

main()
  .catch((err) => {
    console.error('❌ Seeding error:', err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
