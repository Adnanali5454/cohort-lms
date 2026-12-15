import * as dotenv from 'dotenv'
dotenv.config()
import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:5432/lms_tech'
const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  const cohortName = 'FSWD Batch 2024-A'
  const cohort = await prisma.cohort.findFirst({
    where: { name: cohortName },
  })

  if (!cohort) {
    console.error(`❌ Error: Cohort "${cohortName}" not found.`)
    process.exit(1)
  }

  const assignments = await prisma.assignment.findMany({
    where: { cohortId: cohort.id },
    orderBy: { createdAt: 'desc' },
  })

  console.log(`\nVerification results for cohort "${cohortName}":`)
  console.log(`Total Assignments: ${assignments.length}`)
  console.log('──────────────────────────────────────────────────────')
  
  assignments.forEach((a, idx) => {
    console.log(`${idx + 1}. Title: ${a.title}`)
    console.log(`   Created At: ${a.createdAt.toISOString()}`)
    console.log(`   Due Date:   ${a.dueDate.toISOString()}`)
    console.log(`   Max Score:  ${a.maxScore} | Type: ${a.submissionType}`)
    console.log('──────────────────────────────────────────────────────')
  })
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
