// src/lib/auth.ts
import bcrypt from 'bcryptjs'
import { jwtVerify, SignJWT } from 'jose'
import { cookies } from 'next/headers'
import prisma from '@/lib/prisma'
import { UserRole } from '@prisma/client'

// ============================================
// CONFIGURATION
// ============================================

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'fallback-secret-change-in-production'
)

const SESSION_COOKIE = 'session'
const TOKEN_EXPIRY = '7d'

// ============================================
// TYPESCRIPT INTERFACES
// ============================================

export interface TokenPayload {
  userId: string
  email: string
  role: UserRole
  fullName: string
  onboardingCompleted: boolean
  // Standard JWT claims (set automatically by jose)
  iat?: number
  exp?: number
}

export interface SessionUser {
  id: string
  email: string
  fullName: string
  role: UserRole
  phone: string | null
  onboardingCompleted: boolean
  onboardingStep: number
  createdAt: Date
  updatedAt: Date
}

// ============================================
// PASSWORD OPERATIONS
// ============================================

/**
 * Hashes a plain-text password using bcrypt with a cost factor of 12.
 * Always await this — it is intentionally slow for security.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(12)
  return bcrypt.hash(password, salt)
}

/**
 * Compares a plain-text password against a stored bcrypt hash.
 * Returns true if they match, false otherwise.
 */
export async function verifyPassword(
  plain: string,
  hashed: string
): Promise<boolean> {
  return bcrypt.compare(plain, hashed)
}

// ============================================
// TOKEN OPERATIONS (Edge Runtime Compatible)
// ============================================

/**
 * Signs a JWT token using the HS256 algorithm via `jose`.
 * Compatible with the Edge runtime (no Node.js crypto dependency).
 */
export async function signToken(
  payload: Omit<TokenPayload, 'iat' | 'exp'>
): Promise<string> {
  return new SignJWT(payload as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRY)
    .sign(JWT_SECRET)
}

/**
 * Verifies a JWT token and returns the decoded payload.
 * Returns null if the token is invalid, expired, or malformed.
 * Compatible with the Edge runtime.
 */
export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    return payload as TokenPayload
  } catch {
    // Token is expired, malformed, or signature is invalid
    return null
  }
}

// ============================================
// SESSION MANAGEMENT
// ============================================

/**
 * Reads the `session` cookie and verifies the JWT inside it.
 * Returns the decoded TokenPayload if valid, or null if absent/invalid.
 * Use this in Server Components and Server Actions.
 */
export async function getSession(): Promise<TokenPayload | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value

  if (!token) return null

  return verifyToken(token)
}

/**
 * Sets the `session` cookie with the provided JWT token.
 * Marks the cookie as httpOnly and secure in production.
 */
export async function setSession(token: string): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days in seconds
    path: '/',
  })
}

/**
 * Clears the `session` cookie, effectively logging the user out.
 */
export async function clearSession(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
}

// ============================================
// CURRENT USER
// ============================================

/**
 * Fetches the full user record from the database using the active session.
 * Password is explicitly excluded from the returned object.
 * Returns null if the session is missing, invalid, or the user no longer exists.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const session = await getSession()
    if (!session) return null

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        phone: true,
        onboardingCompleted: true,
        onboardingStep: true,
        createdAt: true,
        updatedAt: true,
        // password is intentionally omitted
      },
    })

    return user
  } catch {
    return null
  }
}

// ============================================
// GUARDS (used in Server Actions)
// ============================================

/**
 * Asserts the user is authenticated.
 * Throws an error if no valid session exists — use in Server Actions.
 * Returns the full SessionUser so callers don't need to null-check.
 */
export async function requireAuth(): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) {
    throw new Error('Unauthorized: Please log in to continue.')
  }
  return user
}

/**
 * Asserts the user is authenticated AND has the OWNER role.
 * Throws a Forbidden error if the user is STAFF.
 */
export async function requireOwner(): Promise<SessionUser> {
  const user = await requireAuth()
  if (user.role !== 'OWNER') {
    throw new Error('Forbidden: This action requires Owner permissions.')
  }
  return user
}