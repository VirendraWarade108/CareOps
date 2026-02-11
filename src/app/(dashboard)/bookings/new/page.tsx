// src/app/(dashboard)/bookings/new/page.tsx
'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Calendar, Clock, DollarSign, Loader2, CheckCircle2, ArrowLeft } from 'lucide-react'
import { createBooking, getContacts, getServices } from '@/actions/booking.actions'
import { format } from 'date-fns'
import Link from 'next/link'

export default function NewBookingPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const preSelectedContactId = searchParams.get('contactId')
  
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Form state
  const [contactId, setContactId] = useState(preSelectedContactId || '')
  const [serviceId, setServiceId] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [notes, setNotes] = useState('')

  // Data state
  const [contacts, setContacts] = useState<any[]>([])
  const [services, setServices] = useState<any[]>([])
  const [selectedService, setSelectedService] = useState<any>(null)

  // Load contacts and services
  useEffect(() => {
    async function loadData() {
      const [contactsRes, servicesRes] = await Promise.all([
        getContacts(),
        getServices(),
      ])

      if (contactsRes.success) {
        setContacts(contactsRes.data || [])
      }

      if (servicesRes.success) {
        setServices(servicesRes.data || [])
      }
    }

    loadData()
  }, [])

  // Update selected service details
  useEffect(() => {
    if (serviceId) {
      const service = services.find((s) => s.id === serviceId)
      setSelectedService(service)
    } else {
      setSelectedService(null)
    }
  }, [serviceId, services])

  // Set minimum date to today
  const minDate = format(new Date(), 'yyyy-MM-dd')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    // Validation
    if (!contactId) {
      setError('Please select a contact')
      return
    }

    if (!serviceId) {
      setError('Please select a service')
      return
    }

    if (!date) {
      setError('Please select a date')
      return
    }

    if (!time) {
      setError('Please select a time')
      return
    }

    // Combine date and time
    const scheduledAt = new Date(`${date}T${time}`)

    // Check if time is in the past
    if (scheduledAt < new Date()) {
      setError('Scheduled time must be in the future')
      return
    }

    startTransition(async () => {
      const response = await createBooking({
        contactId,
        serviceId,
        scheduledAt,
        notes: notes.trim() || undefined,
      })

      if (response.success) {
        setSuccess(true)
        setTimeout(() => {
          router.push('/bookings')
          router.refresh()
        }, 2000)
      } else {
        setError(response.message || 'Failed to create booking')
      }
    })
  }

  if (success) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card className="border-t-4 border-t-green-600">
          <CardContent className="p-12">
            <div className="flex flex-col items-center justify-center text-center space-y-4">
              <div className="h-16 w-16 rounded-full bg-gradient-to-r from-green-600 to-teal-600 flex items-center justify-center">
                <CheckCircle2 className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900">
                Booking Created! 🎉
              </h3>
              <p className="text-gray-600">
                The appointment has been scheduled successfully. Redirecting...
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Back Button */}
      <Button variant="ghost" asChild>
        <Link href="/bookings">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Bookings
        </Link>
      </Button>

      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">New Booking</h1>
        <p className="text-gray-500 mt-1">
          Schedule an appointment for a customer
        </p>
      </div>

      {/* Form Card */}
      <Card>
        <CardHeader>
          <CardTitle>Booking Details</CardTitle>
          <CardDescription>
            Fill in the information below to create a new appointment
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Error Alert */}
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Contact Selection */}
            <div className="space-y-2">
              <Label htmlFor="contact">Customer *</Label>
              <Select
                value={contactId}
                onValueChange={setContactId}
                disabled={isPending || !!preSelectedContactId}
              >
                <SelectTrigger id="contact">
                  <SelectValue placeholder="Select a customer" />
                </SelectTrigger>
                <SelectContent>
                  {contacts.map((contact) => (
                    <SelectItem key={contact.id} value={contact.id}>
                      {contact.fullName}
                      {contact.email && (
                        <span className="text-gray-500 ml-2 text-sm">
                          ({contact.email})
                        </span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {contacts.length === 0 && (
                <p className="text-sm text-gray-500">
                  No contacts found.{' '}
                  <Link href="/contacts/new" className="text-blue-600 hover:underline">
                    Create one first
                  </Link>
                </p>
              )}
            </div>

            {/* Service Selection */}
            <div className="space-y-2">
              <Label htmlFor="service">Service *</Label>
              <Select
                value={serviceId}
                onValueChange={setServiceId}
                disabled={isPending}
              >
                <SelectTrigger id="service">
                  <SelectValue placeholder="Select a service" />
                </SelectTrigger>
                <SelectContent>
                  {services.map((service) => (
                    <SelectItem key={service.id} value={service.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{service.name}</span>
                        <span className="text-gray-500 ml-4">
                          ${service.price} • {service.durationMinutes} min
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {services.length === 0 && (
                <p className="text-sm text-gray-500">
                  No services found. Add services in settings first.
                </p>
              )}
            </div>

            {/* Service Details Card (if selected) */}
            {selectedService && (
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="p-4">
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600 mb-1">Duration</p>
                      <div className="flex items-center gap-1 font-medium">
                        <Clock className="h-4 w-4 text-blue-600" />
                        {selectedService.durationMinutes} min
                      </div>
                    </div>
                    <div>
                      <p className="text-gray-600 mb-1">Price</p>
                      <div className="flex items-center gap-1 font-medium">
                        <DollarSign className="h-4 w-4 text-green-600" />
                        ${selectedService.price}
                      </div>
                    </div>
                    <div>
                      <p className="text-gray-600 mb-1">Service</p>
                      <p className="font-medium">{selectedService.name}</p>
                    </div>
                  </div>
                  {selectedService.description && (
                    <p className="text-sm text-gray-600 mt-3">
                      {selectedService.description}
                    </p>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Date and Time */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date *</Label>
                <Input
                  id="date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  min={minDate}
                  disabled={isPending}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="time">Time *</Label>
                <Input
                  id="time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  disabled={isPending}
                  required
                />
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Add any special instructions or notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={isPending}
                rows={4}
              />
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              size="lg"
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              disabled={isPending || !contactId || !serviceId}
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating Booking...
                </>
              ) : (
                <>
                  <Calendar className="mr-2 h-4 w-4" />
                  Create Booking
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}