// src/middleware.ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'fallback-secret-change-in-production'
)
const TOKEN_NAME = 'careops_token'

/**
 * Routes Configuration
 */
const PUBLIC_ROUTES = ['/login', '/register']
const AUTH_ROUTES = ['/login', '/register']
const PROTECTED_ROUTES = ['/dashboard', '/inbox', '/bookings', '/contacts', '/services', '/inventory', '/team', '/settings']
const ONBOARDING_ROUTE = '/onboarding'

/**
 * Middleware Function
 * Protects dashboard routes and enforces onboarding completion
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get(TOKEN_NAME)?.value

  // Allow public routes (booking pages, contact forms, etc.)
  if (pathname.startsWith('/book') || 
      pathname.startsWith('/contact') || 
      pathname.startsWith('/forms') ||
      pathname.startsWith('/api/webhooks') ||
      pathname.startsWith('/_next') ||
      pathname.startsWith('/static')) {
    return NextResponse.next()
  }

  // Check if user is authenticated
  let payload: any = null
  if (token) {
    try {
      const { payload: verifiedPayload } = await jwtVerify(token, JWT_SECRET)
      payload = verifiedPayload
    } catch (error) {
      // Invalid token - clear it
      const response = NextResponse.redirect(new URL('/login', request.url))
      response.cookies.delete(TOKEN_NAME)
      return response
    }
  }

  const isAuthenticated = !!payload
  const isAuthRoute = AUTH_ROUTES.some(route => pathname.startsWith(route))
  const isProtectedRoute = PROTECTED_ROUTES.some(route => pathname.startsWith(route))
  const isOnboardingRoute = pathname.startsWith(ONBOARDING_ROUTE)

  // Redirect authenticated users away from auth pages
  if (isAuthenticated && isAuthRoute) {
    // If onboarding not completed, send to onboarding
    if (!payload.onboardingCompleted) {
      return NextResponse.redirect(new URL(ONBOARDING_ROUTE, request.url))
    }
    // Otherwise send to dashboard
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // Redirect unauthenticated users to login
  if (!isAuthenticated && (isProtectedRoute || isOnboardingRoute)) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // Enforce onboarding completion for protected routes
  if (isAuthenticated && isProtectedRoute && !payload.onboardingCompleted) {
    return NextResponse.redirect(new URL(ONBOARDING_ROUTE, request.url))
  }

  // Redirect to dashboard if onboarding is already completed
  if (isAuthenticated && isOnboardingRoute && payload.onboardingCompleted) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // Allow the request to proceed
  return NextResponse.next()
}

/**
 * Matcher Configuration
 * Define which routes this middleware should run on
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}