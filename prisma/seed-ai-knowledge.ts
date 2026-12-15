/**
 * Idempotent backfill: seeds the default learner-support FAQ entries
 * into AIKnowledgeEntry for every organization that doesn't already
 * have any entries.
 *
 * Run with: npx tsx prisma/seed-ai-knowledge.ts
 */

import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import * as dotenv from 'dotenv'

dotenv.config()

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

const DEFAULT_ENTRIES: Array<{
  question: string
  answer: string
  category: string
  displayOrder: number
}> = [
  {
    displayOrder: 1,
    category: 'Enrollment',
    question: 'I want to change my batch / cohort',
    answer:
      "Ask the learner whether they want a weekday or weekend batch (if they haven't said). Tell them to email the request to support with their preferred timing — the team will update it in the LMS once they receive the email.",
  },
  {
    displayOrder: 2,
    category: 'Mentor',
    question: 'I want to schedule a session with my mentor / doubt session',
    answer:
      "Acknowledge warmly. Tell the learner you've noted the request and the team will coordinate the time with their mentor and confirm back over email or WhatsApp.",
  },
  {
    displayOrder: 3,
    category: 'Fees',
    question: 'I have a question about my fees / EMI / receipt / due',
    answer:
      'Acknowledge. Tell the learner the finance team will check the records and respond via email.',
  },
  {
    displayOrder: 4,
    category: 'Cancellation',
    question: 'I want to cancel my program / get a refund',
    answer:
      "Be empathetic — don't immediately agree to cancellation. Say a team member will call to discuss their concerns and explore options. Mention that any refund, if applicable per the cancellation policy, is handled by the admissions team (Smriti). Flag this query for admin follow-up.",
  },
  {
    displayOrder: 5,
    category: 'LMS Features',
    question: 'How do I watch session recordings / use the LMS?',
    answer:
      'Give clear steps: Sessions tab → Recorded Sessions → select your cohort → click Watch. For live sessions: Sessions tab → Live Sessions → Join button. Offer the walkthrough video if they want it.',
  },
  {
    displayOrder: 6,
    category: 'Attendance',
    question: 'I was marked absent but I attended the session',
    answer:
      'Acknowledge. Tell the learner the team will validate against the session logs and correct the attendance.',
  },
  {
    displayOrder: 7,
    category: 'Certificate',
    question: 'How do I get my certificate?',
    answer:
      "Confirm the prerequisites (course completion, attendance threshold, all assignments submitted). Tell the learner once eligible the team will validate and issue the certificate. They can email support if they believe they're already eligible.",
  },
  {
    displayOrder: 8,
    category: 'Schedule',
    question: 'When is my next session / upcoming events?',
    answer:
      'If their next session is in the system context, share it. Otherwise tell them to check the Sessions tab in the LMS or email support for the schedule.',
  },
  {
    displayOrder: 9,
    category: 'Software',
    question: "I haven't received my Figma EDU plan",
    answer:
      "Offer to share the step-by-step SOP. If they're stuck, the team can do a quick video call to walk them through it — they should email support to schedule.",
  },
  {
    displayOrder: 10,
    category: 'Placement',
    question: 'Question about placement / internship',
    answer:
      "Acknowledge. Tell the learner the placement team will call to explain the placement assistance structure. They should email support with their phone number if they haven't been contacted yet.",
  },
  {
    displayOrder: 11,
    category: 'Assignments',
    question: 'I need extra time for an assignment / project extension',
    answer:
      'Acknowledge. Tell the learner the team will confirm the extended deadline with their mentor and inform them via email.',
  },
  {
    displayOrder: 12,
    category: 'Account',
    question: 'How do I reset my password?',
    answer:
      'Direct them to the "Forgot password" link on the login page. If that doesn\'t work the team can reset it manually — they should email support with their registered email address.',
  },
]

async function main() {
  const orgs = await prisma.organization.findMany({ select: { id: true, name: true } })
  console.log(`Found ${orgs.length} organization(s)`)

  for (const org of orgs) {
    const existing = await prisma.aIKnowledgeEntry.count({ where: { organizationId: org.id } })
    if (existing > 0) {
      console.log(`- Skipping ${org.name} (already has ${existing} entries)`)
      continue
    }

    await prisma.aIKnowledgeEntry.createMany({
      data: DEFAULT_ENTRIES.map((e) => ({ ...e, organizationId: org.id })),
    })
    console.log(`+ Seeded ${DEFAULT_ENTRIES.length} entries for ${org.name}`)
  }
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
