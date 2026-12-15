import type { NextAuthConfig } from 'next-auth'

/**
 * Lightweight NextAuth config for use in middleware (Edge runtime).
 * Must NOT import Prisma, pg, or any Node.js-only packages.
 * The full config with Prisma adapter lives in auth.ts.
 */
export const authConfig: NextAuthConfig = {
  trustHost: true,
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  callbacks: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async session({ session, token }: { session: any; token: any }) {
      if (token) {
        session.user = {
          id: (token.id as string) ?? '',
          email: (token.email as string) ?? '',
          name: (token.name as string) ?? '',
          role: token.role ?? null,
          organizationId: (token.organizationId as string | null) ?? null,
          organizationSlug: (token.organizationSlug as string | null) ?? null,
          avatarUrl: (token.avatarUrl as string | null) ?? null,
        }
      }
      return session
    },
  },
  providers: [], // No providers needed — only used for session reading in middleware
}
