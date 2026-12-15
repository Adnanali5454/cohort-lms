import NextAuth from 'next-auth'
import type { Provider } from 'next-auth/providers'
import { PrismaAdapter } from '@auth/prisma-adapter'
import Credentials from 'next-auth/providers/credentials'
import Google from 'next-auth/providers/google'
import bcrypt from 'bcryptjs'
import prisma from './prisma'
import type { UserRole } from '@prisma/client'

// Check if Google OAuth is properly configured
const isGoogleConfigured =
  process.env.GOOGLE_CLIENT_ID &&
  process.env.GOOGLE_CLIENT_SECRET &&
  !process.env.GOOGLE_CLIENT_ID.includes('your-') &&
  !process.env.GOOGLE_CLIENT_SECRET.includes('your-')

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      email: string
      name: string
      role: UserRole
      organizationId: string | null
      organizationSlug: string | null
      avatarUrl: string | null
    }
  }

  interface User {
    id: string
    email: string
    name: string
    role: UserRole
    organizationId: string | null
    avatarUrl: string | null
  }
}

declare module '@auth/core/jwt' {
  interface JWT {
    id: string
    email: string
    name: string
    role: UserRole
    organizationId: string | null
    organizationSlug: string | null
    avatarUrl: string | null
    /** Epoch ms of the last `lastLogin` activity write — throttles updates. */
    lastActiveWrite?: number
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  // Trust the host header from reverse proxy (Caddy/Nginx)
  // Required for auth() to correctly detect HTTPS and read __Secure- prefixed cookies
  trustHost: true,
  // @ts-expect-error - Adapter type mismatch between next-auth and @auth/prisma-adapter versions
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  providers: [
    // Only include Google provider if credentials are configured
    ...(isGoogleConfigured
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            allowDangerousEmailAccountLinking: true,
          }),
        ]
      : []),
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        organizationSlug: { label: 'Organization', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Email and password are required')
        }

        const email = (credentials.email as string).trim()
        const password = credentials.password as string
        const organizationSlug = credentials.organizationSlug as string | undefined

        // Find user by email
        const user = await prisma.user.findUnique({
          where: { email },
          include: {
            organization: true,
          },
        })

        if (!user || !user.password) {
          throw new Error('Invalid email or password')
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password)
        if (!isPasswordValid) {
          throw new Error('Invalid email or password')
        }

        // Check user status
        if (user.status === 'inactive') {
          throw new Error('Your account has been deactivated')
        }

        // For non-super_admin users, validate organization
        if (user.role !== 'super_admin') {
          if (!user.organizationId) {
            throw new Error('User is not associated with any organization')
          }

          // If organization slug is provided, validate it matches
          if (organizationSlug && user.organization?.slug !== organizationSlug) {
            throw new Error('Invalid organization')
          }
        }

        // Update last login
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLogin: new Date() },
        })

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          organizationId: user.organizationId,
          avatarUrl: user.avatarUrl,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, account }) {
      // Initial sign in
      if (user) {
        token.id = user.id
        token.email = user.email!
        token.name = user.name!
        token.role = user.role
        token.organizationId = user.organizationId
        token.avatarUrl = user.avatarUrl ?? null

        // Fetch organization slug
        if (user.organizationId) {
          const org = await prisma.organization.findUnique({
            where: { id: user.organizationId },
            select: { slug: true },
          })
          token.organizationSlug = org?.slug ?? null
        } else {
          token.organizationSlug = null
        }
      }

      // For OAuth sign-ins, fetch additional user data
      if (account && account.provider !== 'credentials') {
        const dbUser = await prisma.user.findUnique({
          where: { email: token.email as string },
          include: { organization: true },
        })

        if (dbUser) {
          token.id = dbUser.id
          token.role = dbUser.role
          token.organizationId = dbUser.organizationId
          token.organizationSlug = dbUser.organization?.slug ?? null
          token.avatarUrl = dbUser.avatarUrl
        }
      }

      // Activity tracking: keep `lastLogin` fresh so the admin "active learners
      // (last 7 days)" report reflects real usage — not just credential entry.
      // The JWT callback runs on every authenticated request (via middleware),
      // for BOTH credentials and OAuth sessions, so throttle the write to at
      // most once per hour. Fire-and-forget; never block auth on it.
      if (token.id) {
        const nowMs = Date.now()
        const lastWrite = (token.lastActiveWrite as number | undefined) ?? 0
        if (nowMs - lastWrite > 60 * 60 * 1000) {
          token.lastActiveWrite = nowMs
          prisma.user
            .update({ where: { id: token.id as string }, data: { lastLogin: new Date() } })
            .catch((e) => console.error('lastLogin activity update failed:', e))
        }
      }

      return token
    },
    async session({ session, token }) {
      // @ts-expect-error - Custom session user type
      session.user = {
        id: token.id as string,
        email: token.email as string,
        name: token.name as string,
        role: token.role as UserRole,
        organizationId: token.organizationId as string | null,
        organizationSlug: token.organizationSlug as string | null,
        avatarUrl: token.avatarUrl as string | null,
      }
      return session
    },
    async signIn({ user, account }) {
      // Allow credentials sign-in (already validated in authorize)
      if (account?.provider === 'credentials') {
        return true
      }

      // For OAuth, check if user exists and is active
      if (user.email) {
        const existingUser = await prisma.user.findUnique({
          where: { email: user.email },
        })

        if (existingUser) {
          if (existingUser.status === 'inactive') {
            return false
          }
          return true
        }

        // New OAuth user - they need to be invited or have an organization
        // For now, block new OAuth sign-ups without prior invitation
        return false
      }

      return false
    },
  },
})
