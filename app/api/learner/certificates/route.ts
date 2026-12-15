import { NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'

// GET /api/learner/certificates - Get all certificates
export async function GET() {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id

    // Get all certificates
    const certificates = await prisma.certificate.findMany({
      where: { learnerId: userId },
      orderBy: { issuedAt: 'desc' },
    })

    // Get cohort details for each certificate
    const cohortIds = [...new Set(certificates.map(c => c.cohortId))]
    const cohorts = await prisma.cohort.findMany({
      where: { id: { in: cohortIds } },
      include: {
        course: {
          select: { id: true, title: true, thumbnailUrl: true },
        },
      },
    })

    const cohortMap = new Map(cohorts.map(c => [c.id, c]))

    // Get eligible cohorts (completed but no certificate yet)
    const enrollments = await prisma.cohortLearner.findMany({
      where: {
        learnerId: userId,
        progress: { gte: 100 },
        completedAt: { not: null },
      },
      include: {
        cohort: {
          include: {
            course: {
              select: { id: true, title: true, thumbnailUrl: true },
            },
          },
        },
      },
    })

    const certificateCohortIds = new Set(certificates.map(c => c.cohortId))
    const eligibleCohorts = enrollments
      .filter(e => !certificateCohortIds.has(e.cohortId))
      .map(e => ({
        cohortId: e.cohortId,
        cohortName: e.cohort.name,
        course: e.cohort.course,
        completedAt: e.completedAt?.toISOString(),
        score: e.score,
      }))

    // Build certificate list
    const certificateList = certificates.map(cert => {
      const cohort = cohortMap.get(cert.cohortId)
      return {
        id: cert.id,
        certificateNumber: cert.certificateNumber,
        status: cert.status,
        issuedAt: cert.issuedAt?.toISOString() || null,
        expiresAt: cert.expiresAt?.toISOString() || null,
        downloadUrl: cert.downloadUrl,
        verificationUrl: null, // Can be generated from certificate number if needed
        finalScore: cert.finalScore || 0,
        course: cohort?.course ? {
          id: cohort.course.id,
          title: cohort.course.title,
          thumbnailUrl: cohort.course.thumbnailUrl,
        } : null,
        cohort: cohort ? {
          id: cohort.id,
          name: cohort.name,
        } : null,
      }
    })

    return NextResponse.json({
      certificates: certificateList,
      eligibleCohorts,
      summary: {
        total: certificates.length,
        issued: certificates.filter(c => c.status === 'issued').length,
        pending: certificates.filter(c => c.status === 'pending').length,
        expired: certificates.filter(c => c.expiresAt && new Date(c.expiresAt) < new Date()).length,
      },
    })
  } catch (error) {
    console.error('Learner certificates error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch certificates' },
      { status: 500 }
    )
  }
}
