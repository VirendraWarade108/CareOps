// src/lib/prisma.ts
import { PrismaClient } from '@prisma/client'

/**
 * PrismaClient Singleton
 * Prevents multiple instances in development due to hot reloading
 * See: https://www.prisma.io/docs/guides/other/troubleshooting-orm/help-articles/nextjs-prisma-client-dev-practices
 */

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? ['query', 'error', 'warn']
        : ['error'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

/**
 * Helper function to gracefully disconnect Prisma
 * Useful for serverless environments or cleanup
 */
export async function disconnectPrisma() {
  await prisma.$disconnect()
}

/**
 * Type-safe Prisma client export
 */
export type PrismaClientType = typeof prisma
export default prisma