// src/actions/onboarding.actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { processOnboardingInput, AIOnboardingResult } from '@/lib/ai'
import { UserRole } from '@prisma/client'

/**
 * Response Types
 */
export interface OnboardingResponse {
  success: boolean
  message: string
  data?: any
  error?: string
}

/**
 * Step 1: Start AI Onboarding
 * Processes natural language input and returns structured data for review
 */
export async function startAIOnboarding(
  input: string
): Promise<OnboardingResponse> {
  try {
    const user = await requireAuth()

    if (!input || input.trim().length < 10) {
      return {
        success: false,
        message: 'Please provide more details about your business',
        error: 'Input too short',
      }
    }

    // Process with AI
    const result = await processOnboardingInput(input, user.email)

    return {
      success: true,
      message: 'AI processing complete',
      data: result,
    }
  } catch (error) {
    console.error('AI onboarding error:', error)
    return {
      success: false,
      message: 'Failed to process your input',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Step 2: Complete Onboarding
 * Saves all onboarding data in a single transaction
 */
export async function completeOnboarding(
  data: AIOnboardingResult
): Promise<OnboardingResponse> {
  try {
    const user = await requireAuth()

    // Validate required data
    if (!data.businessProfile?.businessName) {
      return {
        success: false,
        message: 'Business name is required',
        error: 'Missing business name',
      }
    }

    if (!data.services || data.services.length === 0) {
      return {
        success: false,
        message: 'At least one service is required',
        error: 'No services provided',
      }
    }

    // Use Prisma transaction to ensure atomicity
    await prisma.$transaction(async (tx) => {
      // 1. Create or Update Business Settings
      const existingSettings = await tx.businessSettings.findFirst()

      if (existingSettings) {
        await tx.businessSettings.update({
          where: { id: existingSettings.id },
          data: {
            businessName: data.businessProfile.businessName,
            businessEmail: data.businessProfile.businessEmail,
            businessPhone: data.businessProfile.businessPhone,
            businessHours: data.businessHours,
            timezone: data.businessProfile.timezone,
          },
        })
      } else {
        await tx.businessSettings.create({
          data: {
            businessName: data.businessProfile.businessName,
            businessEmail: data.businessProfile.businessEmail,
            businessPhone: data.businessProfile.businessPhone,
            businessHours: data.businessHours,
            timezone: data.businessProfile.timezone,
          },
        })
      }

      // 2. Create Services
      for (const service of data.services) {
        await tx.service.create({
          data: {
            name: service.name,
            description: service.description,
            durationMinutes: service.durationMinutes,
            price: service.price,
            active: true,
          },
        })
      }

      // 3. Update User to mark onboarding as completed
      await tx.user.update({
        where: { id: user.id },
        data: {
          onboardingCompleted: true,
          onboardingStep: 5,
          fullName: user.fullName || data.businessProfile.businessName,
        },
      })
    })

    // Revalidate paths to reflect changes
    revalidatePath('/dashboard')
    revalidatePath('/onboarding')

    return {
      success: true,
      message: 'Onboarding completed successfully!',
      data: { redirect: '/dashboard' },
    }
  } catch (error) {
    console.error('Complete onboarding error:', error)
    return {
      success: false,
      message: 'Failed to complete onboarding',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Manual Step 1: Update Business Profile
 */
export async function updateBusinessProfile(data: {
  businessName: string
  businessPhone?: string
  timezone: string
}): Promise<OnboardingResponse> {
  try {
    const user = await requireAuth()

    await prisma.$transaction(async (tx) => {
      const existingSettings = await tx.businessSettings.findFirst()

      if (existingSettings) {
        await tx.businessSettings.update({
          where: { id: existingSettings.id },
          data: {
            businessName: data.businessName,
            businessPhone: data.businessPhone || null,
            timezone: data.timezone,
          },
        })
      } else {
        await tx.businessSettings.create({
          data: {
            businessName: data.businessName,
            businessEmail: user.email,
            businessPhone: data.businessPhone || null,
            timezone: data.timezone,
            businessHours: {
              monday: { open: '09:00', close: '17:00', closed: false },
              tuesday: { open: '09:00', close: '17:00', closed: false },
              wednesday: { open: '09:00', close: '17:00', closed: false },
              thursday: { open: '09:00', close: '17:00', closed: false },
              friday: { open: '09:00', close: '17:00', closed: false },
              saturday: { open: '09:00', close: '17:00', closed: true },
              sunday: { open: '09:00', close: '17:00', closed: true },
            },
          },
        })
      }

      await tx.user.update({
        where: { id: user.id },
        data: { onboardingStep: Math.max(user.onboardingStep, 1) },
      })
    })

    revalidatePath('/onboarding')

    return {
      success: true,
      message: 'Business profile updated',
    }
  } catch (error) {
    console.error('Update business profile error:', error)
    return {
      success: false,
      message: 'Failed to update business profile',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Manual Step 2: Update Business Hours
 */
export async function updateBusinessHours(hours: {
  [key: string]: { open: string; close: string; closed: boolean }
}): Promise<OnboardingResponse> {
  try {
    const user = await requireAuth()

    const settings = await prisma.businessSettings.findFirst()

    if (!settings) {
      return {
        success: false,
        message: 'Please complete business profile first',
        error: 'No business settings found',
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.businessSettings.update({
        where: { id: settings.id },
        data: { businessHours: hours },
      })

      await tx.user.update({
        where: { id: user.id },
        data: { onboardingStep: Math.max(user.onboardingStep, 2) },
      })
    })

    revalidatePath('/onboarding')

    return {
      success: true,
      message: 'Business hours updated',
    }
  } catch (error) {
    console.error('Update business hours error:', error)
    return {
      success: false,
      message: 'Failed to update business hours',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Manual Step 3: Create Service
 */
export async function createService(service: {
  name: string
  description?: string
  durationMinutes: number
  price: number
}): Promise<OnboardingResponse> {
  try {
    const user = await requireAuth()

    await prisma.$transaction(async (tx) => {
      await tx.service.create({
        data: {
          name: service.name,
          description: service.description || '',
          durationMinutes: service.durationMinutes,
          price: service.price,
          active: true,
        },
      })

      await tx.user.update({
        where: { id: user.id },
        data: { onboardingStep: Math.max(user.onboardingStep, 3) },
      })
    })

    revalidatePath('/onboarding')

    return {
      success: true,
      message: 'Service created successfully',
    }
  } catch (error) {
    console.error('Create service error:', error)
    return {
      success: false,
      message: 'Failed to create service',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Manual Step 4: Invite Staff (Optional - can be skipped)
 */
export async function inviteStaff(data: {
  email: string
  fullName: string
}): Promise<OnboardingResponse> {
  try {
    const user = await requireAuth()

    if (user.role !== 'OWNER') {
      return {
        success: false,
        message: 'Only owners can invite staff',
        error: 'Forbidden',
      }
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
    })

    if (existingUser) {
      return {
        success: false,
        message: 'A user with this email already exists',
        error: 'Duplicate email',
      }
    }

    // In production, send invitation email
    // For now, just update onboarding step

    await prisma.user.update({
      where: { id: user.id },
      data: { onboardingStep: Math.max(user.onboardingStep, 4) },
    })

    revalidatePath('/onboarding')

    return {
      success: true,
      message: 'Staff invitation sent (demo mode)',
    }
  } catch (error) {
    console.error('Invite staff error:', error)
    return {
      success: false,
      message: 'Failed to invite staff',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Skip Staff Invitation Step
 */
export async function skipStaffInvitation(): Promise<OnboardingResponse> {
  try {
    const user = await requireAuth()

    await prisma.user.update({
      where: { id: user.id },
      data: { onboardingStep: Math.max(user.onboardingStep, 4) },
    })

    revalidatePath('/onboarding')

    return {
      success: true,
      message: 'Staff invitation skipped',
    }
  } catch (error) {
    console.error('Skip staff invitation error:', error)
    return {
      success: false,
      message: 'Failed to skip step',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Get Current Onboarding State
 */
export async function getOnboardingState(): Promise<OnboardingResponse> {
  try {
    const user = await requireAuth()

    const settings = await prisma.businessSettings.findFirst()
    const services = await prisma.service.findMany({
      where: { active: true },
      take: 5,
    })

    return {
      success: true,
      message: 'Onboarding state retrieved',
      data: {
        currentStep: user.onboardingStep,
        completed: user.onboardingCompleted,
        settings,
        services,
      },
    }
  } catch (error) {
    console.error('Get onboarding state error:', error)
    return {
      success: false,
      message: 'Failed to get onboarding state',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}