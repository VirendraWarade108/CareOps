// src/middleware.ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'
import type { TokenPayload } from '@/lib/auth'

// ============================================
// CONFIGURATION
// ============================================

// Must be duplicated here — middleware runs on the Edge Runtime
// and cannot import from src/lib/auth.ts (which uses next/headers).
const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'fallback-secret-change-in-production'
)

const SESSION_COOKIE = 'session'

// ============================================
// ROUTE DEFINITIONS
// ============================================

/** Routes that require a valid session to access. */
const PROTECTED_PREFIXES = [
  '/dashboard',
  '/customers',
  '/bookings',
  '/inventory',
  '/contacts',
  '/inbox',
  '/services',
  '/settings',
  '/team',
]

/** Auth routes — authenticated users should be redirected away from these. */
const AUTH_ROUTES = ['/login', '/register']

/** Routes always accessible regardless of auth state. */
const PUBLIC_PREFIXES = [
  '/book',
  '/forms',
  '/contact',
  '/api/webhooks',
  '/_next',
  '/static',
  '/favicon.ico',
]

// ============================================
// HELPERS
// ============================================

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some((route) => pathname.startsWith(route))
}

async function decodeSession(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    return payload as TokenPayload
  } catch {
    return null
  }
}

// ============================================
// MIDDLEWARE
// ============================================

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Always allow public routes through immediately
  if (isPublicRoute(pathname)) {
    return NextResponse.next()
  }

  // Read and verify the session cookie
  const token = request.cookies.get(SESSION_COOKIE)?.value
  let session: TokenPayload | null = null

  if (token) {
    session = await decodeSession(token)

    // Token exists but is invalid/expired — clear it and redirect to login
    if (!session) {
      const response = NextResponse.redirect(new URL('/login', request.url))
      response.cookies.delete(SESSION_COOKIE)
      return response
    }
  }

  const isAuthenticated = session !== null

  // ── Authenticated user hitting an auth route ──────────────────────────────
  // e.g. a logged-in user navigates to /login or /register
  if (isAuthenticated && isAuthRoute(pathname)) {
    const destination = session!.onboardingCompleted
      ? '/dashboard'
      : '/onboarding'
    return NextResponse.redirect(new URL(destination, request.url))
  }

  // ── Unauthenticated user hitting a protected route ────────────────────────
  if (!isAuthenticated && isProtectedRoute(pathname)) {
    const loginUrl = new URL('/login', request.url)
    // Preserve intended destination so we can redirect after login
    loginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // ── Authenticated user on a protected route, onboarding incomplete ────────
  if (
    isAuthenticated &&
    isProtectedRoute(pathname) &&
    !session!.onboardingCompleted &&
    !pathname.startsWith('/onboarding')
  ) {
    return NextResponse.redirect(new URL('/onboarding', request.url))
  }

  // ── Authenticated user hits /onboarding but already completed it ──────────
  if (
    isAuthenticated &&
    pathname.startsWith('/onboarding') &&
    session!.onboardingCompleted
  ) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // ── Unauthenticated user hits /onboarding ─────────────────────────────────
  if (!isAuthenticated && pathname.startsWith('/onboarding')) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // All other cases — allow through
  return NextResponse.next()
}

// ============================================
// MATCHER
// ============================================

export const config = {
  matcher: [
    /*
     * Run middleware on all paths EXCEPT:
     * - _next/static  (static asset chunks)
     * - _next/image   (image optimisation)
     * - favicon.ico
     * - Any file with an extension (e.g. .svg, .png, .jpg)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)',
  ],
}