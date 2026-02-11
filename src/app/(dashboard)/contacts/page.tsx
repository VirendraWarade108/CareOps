// src/app/(dashboard)/contacts/page.tsx
import { Suspense } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { 
  UserPlus, 
  Mail, 
  Phone, 
  Calendar,
  MessageSquare,
  Search
} from 'lucide-react'
import { getContacts } from '@/actions/booking.actions'
import { formatDistanceToNow } from 'date-fns'

async function ContactsTable({ searchQuery }: { searchQuery?: string }) {
  const response = await getContacts(searchQuery)
  const contacts = response.data || []

  if (contacts.length === 0) {
    return (
      <div className="text-center py-12">
        <UserPlus className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          {searchQuery ? 'No contacts found' : 'No contacts yet'}
        </h3>
        <p className="text-gray-500 mb-6">
          {searchQuery
            ? 'Try a different search term'
            : 'Get started by creating your first contact'}
        </p>
        {!searchQuery && (
          <Button asChild>
            <Link href="/contacts/new">
              <UserPlus className="mr-2 h-4 w-4" />
              Add Contact
            </Link>
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {contacts.map((contact: any) => (
        <Card key={contact.id} className="hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4 flex-1">
                {/* Avatar */}
                <div className="h-12 w-12 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white font-semibold text-lg flex-shrink-0">
                  {contact.fullName.charAt(0).toUpperCase()}
                </div>

                {/* Contact Info */}
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {contact.fullName}
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-3">
                    {contact.email && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Mail className="h-4 w-4 text-gray-400" />
                        <span className="truncate">{contact.email}</span>
                      </div>
                    )}
                    {contact.phone && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <span>{contact.phone}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      <span>{contact._count.bookings} bookings</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MessageSquare className="h-3 w-3" />
                      <span>{contact._count.conversations} conversations</span>
                    </div>
                    <span>
                      Added {formatDistanceToNow(new Date(contact.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 ml-4">
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/contacts/${contact.id}`}>
                    View Details
                  </Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href={`/bookings/new?contactId=${contact.id}`}>
                    <Calendar className="mr-2 h-4 w-4" />
                    Book
                  </Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: { search?: string }
}) {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Contacts</h1>
          <p className="text-gray-500 mt-1">
            Manage your customer relationships
          </p>
        </div>
        <Button asChild>
          <Link href="/contacts/new">
            <UserPlus className="mr-2 h-4 w-4" />
            Add Contact
          </Link>
        </Button>
      </div>

      {/* Search Bar */}
      <Card>
        <CardContent className="p-4">
          <form action="/contacts" method="get" className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              name="search"
              placeholder="Search by name, email, or phone..."
              defaultValue={searchParams.search}
              className="pl-10"
            />
          </form>
        </CardContent>
      </Card>

      {/* Contacts List */}
      <Suspense fallback={<div className="text-center py-12">Loading contacts...</div>}>
        <ContactsTable searchQuery={searchParams.search} />
      </Suspense>
    </div>
  )
}