// src/actions/booking.actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import { BookingStatus } from '@prisma/client'

/**
 * Response Types
 */
export interface BookingResponse {
  success: boolean
  message: string
  data?: any
  error?: string
}

/**
 * Create or Update Contact
 */
export async function createContact(data: {
  email?: string
  fullName: string
  phone?: string
  metadata?: any
}): Promise<BookingResponse> {
  try {
    await requireAuth()

    // Validate required fields
    if (!data.fullName || data.fullName.trim().length < 2) {
      return {
        success: false,
        message: 'Full name is required (minimum 2 characters)',
        error: 'Invalid name',
      }
    }

    // Check if contact exists by email (if provided)
    let contact
    if (data.email) {
      const existingContact = await prisma.contact.findUnique({
        where: { email: data.email },
      })

      if (existingContact) {
        // Update existing contact
        contact = await prisma.contact.update({
          where: { id: existingContact.id },
          data: {
            fullName: data.fullName,
            phone: data.phone || existingContact.phone,
            metadata: data.metadata || existingContact.metadata,
          },
        })

        return {
          success: true,
          message: 'Contact updated successfully',
          data: contact,
        }
      }
    }

    // Create new contact
    contact = await prisma.contact.create({
      data: {
        email: data.email || null,
        fullName: data.fullName,
        phone: data.phone || null,
        metadata: data.metadata || null,
      },
    })

    revalidatePath('/contacts')

    return {
      success: true,
      message: 'Contact created successfully',
      data: contact,
    }
  } catch (error) {
    console.error('Create contact error:', error)
    return {
      success: false,
      message: 'Failed to create contact',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Get All Contacts (with search)
 */
export async function getContacts(searchQuery?: string): Promise<BookingResponse> {
  try {
    await requireAuth()

    const contacts = await prisma.contact.findMany({
      where: searchQuery
        ? {
            OR: [
              { fullName: { contains: searchQuery, mode: 'insensitive' } },
              { email: { contains: searchQuery, mode: 'insensitive' } },
              { phone: { contains: searchQuery, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            bookings: true,
            conversations: true,
          },
        },
      },
    })

    return {
      success: true,
      message: 'Contacts retrieved',
      data: contacts,
    }
  } catch (error) {
    console.error('Get contacts error:', error)
    return {
      success: false,
      message: 'Failed to retrieve contacts',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Get Single Contact
 */
export async function getContact(contactId: string): Promise<BookingResponse> {
  try {
    await requireAuth()

    const contact = await prisma.contact.findUnique({
      where: { id: contactId },
      include: {
        bookings: {
          include: { service: true },
          orderBy: { scheduledAt: 'desc' },
        },
        conversations: {
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    if (!contact) {
      return {
        success: false,
        message: 'Contact not found',
        error: 'Not found',
      }
    }

    return {
      success: true,
      message: 'Contact retrieved',
      data: contact,
    }
  } catch (error) {
    console.error('Get contact error:', error)
    return {
      success: false,
      message: 'Failed to retrieve contact',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Create Booking (UPDATED with optional status parameter)
 */
export async function createBooking(data: {
  contactId: string
  serviceId: string
  scheduledAt: Date | string
  notes?: string
  assignedToUserId?: string
  status?: BookingStatus // NEW: Optional status parameter
}): Promise<BookingResponse> {
  try {
    const user = await requireAuth()

    // Validate contact exists
    const contact = await prisma.contact.findUnique({
      where: { id: data.contactId },
    })

    if (!contact) {
      return {
        success: false,
        message: 'Contact not found',
        error: 'Invalid contact',
      }
    }

    // Validate service exists
    const service = await prisma.service.findUnique({
      where: { id: data.serviceId },
    })

    if (!service) {
      return {
        success: false,
        message: 'Service not found',
        error: 'Invalid service',
      }
    }

    // Validate scheduled time is in the future
    const scheduledDate = new Date(data.scheduledAt)
    if (scheduledDate < new Date()) {
      return {
        success: false,
        message: 'Scheduled time must be in the future',
        error: 'Invalid time',
      }
    }

    // Create booking with optional status (defaults to PENDING)
    const booking = await prisma.booking.create({
      data: {
        contactId: data.contactId,
        serviceId: data.serviceId,
        scheduledAt: scheduledDate,
        durationMinutes: service.durationMinutes,
        notes: data.notes || null,
        assignedToUserId: data.assignedToUserId || user.id,
        status: data.status || 'PENDING', // NEW: Use provided status or default to PENDING
      },
      include: {
        contact: true,
        service: true,
        assignedToUser: true,
      },
    })

    revalidatePath('/bookings')
    revalidatePath('/dashboard')

    return {
      success: true,
      message: 'Booking created successfully',
      data: booking,
    }
  } catch (error) {
    console.error('Create booking error:', error)
    return {
      success: false,
      message: 'Failed to create booking',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Get All Bookings (with filters)
 */
export async function getBookings(filters?: {
  status?: BookingStatus
  contactId?: string
  startDate?: Date
  endDate?: Date
}): Promise<BookingResponse> {
  try {
    await requireAuth()

    const bookings = await prisma.booking.findMany({
      where: {
        ...(filters?.status && { status: filters.status }),
        ...(filters?.contactId && { contactId: filters.contactId }),
        ...(filters?.startDate &&
          filters?.endDate && {
            scheduledAt: {
              gte: filters.startDate,
              lte: filters.endDate,
            },
          }),
      },
      include: {
        contact: true,
        service: true,
        assignedToUser: true,
      },
      orderBy: { scheduledAt: 'asc' },
    })

    return {
      success: true,
      message: 'Bookings retrieved',
      data: bookings,
    }
  } catch (error) {
    console.error('Get bookings error:', error)
    return {
      success: false,
      message: 'Failed to retrieve bookings',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Update Booking Status (UPDATED with cancellation logging)
 */
export async function updateBookingStatus(
  bookingId: string,
  status: BookingStatus
): Promise<BookingResponse> {
  try {
    await requireAuth()

    // Fetch booking before update to log cancellations
    const existingBooking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        contact: true,
        service: true,
      },
    })

    if (!existingBooking) {
      return {
        success: false,
        message: 'Booking not found',
        error: 'Not found',
      }
    }

    // Update booking status
    const booking = await prisma.booking.update({
      where: { id: bookingId },
      data: { status },
      include: {
        contact: true,
        service: true,
      },
    })

    // NEW: Log cancellations for revenue tracking
    if (status === 'CANCELLED') {
      const lostRevenue = Number(existingBooking.service.price)
      console.log('📊 BOOKING CANCELLED - Revenue Impact')
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
      console.log(`Booking ID: ${bookingId}`)
      console.log(`Customer: ${existingBooking.contact.fullName}`)
      console.log(`Service: ${existingBooking.service.name}`)
      console.log(`Lost Revenue: $${lostRevenue.toFixed(2)}`)
      console.log(`Scheduled: ${existingBooking.scheduledAt.toISOString()}`)
      console.log(`Previous Status: ${existingBooking.status}`)
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
      
      // In production, this could:
      // - Send to analytics service
      // - Update revenue reports
      // - Trigger notifications
      // - Create audit log entry
    }

    revalidatePath('/bookings')
    revalidatePath('/dashboard')

    return {
      success: true,
      message: `Booking ${status.toLowerCase()} successfully`,
      data: booking,
    }
  } catch (error) {
    console.error('Update booking status error:', error)
    return {
      success: false,
      message: 'Failed to update booking',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Delete Booking
 */
export async function deleteBooking(bookingId: string): Promise<BookingResponse> {
  try {
    await requireAuth()

    await prisma.booking.delete({
      where: { id: bookingId },
    })

    revalidatePath('/bookings')
    revalidatePath('/dashboard')

    return {
      success: true,
      message: 'Booking deleted successfully',
    }
  } catch (error) {
    console.error('Delete booking error:', error)
    return {
      success: false,
      message: 'Failed to delete booking',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Get All Services (for dropdowns)
 */
export async function getServices(): Promise<BookingResponse> {
  try {
    await requireAuth()

    const services = await prisma.service.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
    })

    return {
      success: true,
      message: 'Services retrieved',
      data: services,
    }
  } catch (error) {
    console.error('Get services error:', error)
    return {
      success: false,
      message: 'Failed to retrieve services',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}