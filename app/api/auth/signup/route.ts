import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import prisma from '@/app/lib/prisma'
import { sendAdminWelcomeEmail } from '@/app/lib/email'

// Public self-signup is disabled. Organizations and their admins are created
// only by the super admin (see /api/superadmin/organizations). This endpoint
// previously let any visitor create a new organization and become its admin.
const ENABLE_SELF_SIGNUP = false

export async function POST(request: Request) {
  if (!ENABLE_SELF_SIGNUP) {
    return NextResponse.json(
      { error: 'Self-signup is disabled. Please contact your administrator.' },
      { status: 403 }
    )
  }

  try {
    const body = await request.json()
    const { name, email, password, companyName } = body

    // Validate required fields
    if (!name || !email || !password || !companyName) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      )
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address' },
        { status: 400 }
      )
    }

    // Validate password length
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      )
    }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email already exists' },
        { status: 400 }
      )
    }

    // Generate slug from company name
    const baseSlug = companyName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')

    // Check if slug exists and make it unique if needed
    let slug = baseSlug
    let slugSuffix = 0
    while (true) {
      const existingOrg = await prisma.organization.findUnique({
        where: { slug },
      })
      if (!existingOrg) break
      slugSuffix++
      slug = `${baseSlug}-${slugSuffix}`
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Create organization and admin user in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create organization
      const organization = await tx.organization.create({
        data: {
          name: companyName,
          slug,
          status: 'active',
        },
      })

      // Create admin user
      const user = await tx.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          role: 'admin',
          status: 'active',
          organizationId: organization.id,
        },
      })

      return { organization, user }
    })

    // Send welcome email (non-blocking)
    const loginUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/login`
    sendAdminWelcomeEmail({
      name,
      email,
      organizationName: companyName,
      loginUrl,
    }).catch((emailError) => {
      console.error('Failed to send welcome email:', emailError)
    })

    return NextResponse.json({
      success: true,
      organization: {
        id: result.organization.id,
        name: result.organization.name,
        slug: result.organization.slug,
      },
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
      },
    })
  } catch (error) {
    console.error('Signup error:', error)
    return NextResponse.json(
      { error: 'An error occurred during signup. Please try again.' },
      { status: 500 }
    )
  }
}
