import NextAuth from 'next-auth'
import { NextResponse } from 'next/server'
import { authConfig } from '@/app/lib/auth.config'

// Use a lightweight NextAuth instance (no Prisma) for middleware.
// This uses NextAuth's own cookie reading logic so it always finds
// the session regardless of cookie name (authjs.* or next-auth.*).
const { auth } = NextAuth(authConfig)

// Routes that don't require authentication
const publicRoutes = ['/', '/login', '/signup', '/reset-password', '/api/auth', '/api-docs', '/api/cron', '/api/integrations']

// Routes that require super_admin role
const superAdminRoutes = ['/superadmin']

// Routes accessible by all authenticated roles
const sharedRoutes = ['/profile', '/settings']

// Role-based route permissions
const roleRoutes: Record<string, string[]> = {
  learner: ['/learner', '/assistant', ...sharedRoutes],
  mentor: ['/mentor', '/assistant', ...sharedRoutes],
  admin: ['/admin', '/mentor', '/learner', '/assistant', ...sharedRoutes],
  super_admin: ['/superadmin', ...sharedRoutes],
}

export default auth((req) => {
  const { nextUrl } = req
  const pathname = nextUrl.pathname

  // req.auth is the session set by NextAuth (null if not authenticated)
  const session = req.auth
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const userRole = (session?.user as any)?.role as string | undefined

  // Check if it's a public route
  const isPublicRoute = publicRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  )

  // Allow public routes
  if (isPublicRoute) {
    // Redirect authenticated users away from login/signup
    if (session && userRole && (pathname === '/login' || pathname === '/signup')) {
      const redirectUrl =
        userRole === 'super_admin' ? '/superadmin' : `/${userRole === 'admin' ? 'admin' : userRole}`
      return NextResponse.redirect(new URL(redirectUrl, nextUrl))
    }
    return NextResponse.next()
  }

  // Check authentication for protected routes
  if (!session || !userRole) {
    const loginUrl = new URL('/login', nextUrl)
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // Check super admin routes
  const isSuperAdminRoute = superAdminRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  )

  if (isSuperAdminRoute && userRole !== 'super_admin') {
    // Redirect non-super-admins away from super admin routes
    const redirectUrl = userRole === 'admin' ? '/admin' : `/${userRole}`
    return NextResponse.redirect(new URL(redirectUrl, nextUrl))
  }

  // Check role-based access
  const allowedRoutes = roleRoutes[userRole] || []
  const hasAccess = allowedRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  )

  // Super admin trying to access regular dashboard routes (but allow shared routes)
  const isSharedRoute = sharedRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  )
  if (userRole === 'super_admin' && !isSuperAdminRoute && !isSharedRoute && !pathname.startsWith('/api')) {
    return NextResponse.redirect(new URL('/superadmin', nextUrl))
  }

  if (!hasAccess && !pathname.startsWith('/api')) {
    // Redirect to user's default route
    const defaultRoute =
      userRole === 'super_admin'
        ? '/superadmin'
        : userRole === 'admin'
          ? '/admin'
          : `/${userRole}`
    return NextResponse.redirect(new URL(defaultRoute, nextUrl))
  }

  return NextResponse.next()
})

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * - api/auth routes (handled by NextAuth)
     */
    '/((?!_next/static|_next/image|favicon.ico|public/|api/auth).*)',
  ],
}
