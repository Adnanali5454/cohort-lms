import type { UserRole } from '@prisma/client'
import 'next-auth'
import '@auth/core/jwt'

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
  }
}
