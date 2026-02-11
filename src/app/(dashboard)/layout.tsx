// src/app/(dashboard)/layout.tsx
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import DashboardShell from '@/components/dashboard/dashboard-shell'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Check authentication
  const user = await getCurrentUser()
  
  if (!user) {
    redirect('/login')
  }

  // Check onboarding completion
  if (!user.onboardingCompleted) {
    redirect('/onboarding')
  }

  // Fetch business settings for navbar
  const businessSettings = await prisma.businessSettings.findFirst()

  return (
    <DashboardShell user={user} businessSettings={businessSettings}>
      {children}
    </DashboardShell>
  )
}