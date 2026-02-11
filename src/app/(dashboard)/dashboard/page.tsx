// src/app/(dashboard)/dashboard/page.tsx
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { 
  Calendar, 
  Users, 
  DollarSign, 
  TrendingUp,
  AlertTriangle,
  Clock,
  CheckCircle2
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

export default async function DashboardPage() {
  const user = await getCurrentUser()

  // Fetch dashboard data
  const [
    totalBookings,
    pendingBookings,
    upcomingBookings,
    totalContacts,
    newContactsThisWeek,
    lowStockItems,
    recentBookings,
  ] = await Promise.all([
    // Total bookings count
    prisma.booking.count(),
    
    // Pending bookings count
    prisma.booking.count({
      where: { status: 'PENDING' },
    }),
    
    // Upcoming bookings (next 7 days)
    prisma.booking.findMany({
      where: {
        scheduledAt: {
          gte: new Date(),
          lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
      include: {
        contact: true,
        service: true,
      },
      orderBy: { scheduledAt: 'asc' },
      take: 5,
    }),
    
    // Total contacts
    prisma.contact.count(),
    
    // New contacts (last 7 days)
    prisma.contact.count({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        },
      },
    }),
    
    // Low stock items
    prisma.inventoryItem.findMany({
      where: {
        quantityCurrent: {
          lte: prisma.inventoryItem.fields.quantityThreshold,
        },
      },
      take: 5,
    }),
    
    // Recent bookings
    prisma.booking.findMany({
      include: {
        contact: true,
        service: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
  ])

  // Calculate placeholder revenue (price * confirmed bookings)
  const confirmedBookings = await prisma.booking.findMany({
    where: { status: 'CONFIRMED' },
    include: { service: true },
  })
  const totalRevenue = confirmedBookings.reduce((sum, booking) => {
    return sum + Number(booking.service.price)
  }, 0)

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome back, {user?.fullName.split(' ')[0]}! 👋
        </h1>
        <p className="text-gray-500 mt-1">
          Here's what's happening with your business today
        </p>
      </div>

      {/* Inventory Alerts */}
      {lowStockItems.length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Low Stock Alert</AlertTitle>
          <AlertDescription>
            {lowStockItems.length} item{lowStockItems.length > 1 ? 's' : ''} running low:{' '}
            {lowStockItems.map((item) => item.name).join(', ')}
          </AlertDescription>
        </Alert>
      )}

      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Total Bookings */}
        <Card className="border-t-4 border-t-blue-600">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Bookings
            </CardTitle>
            <Calendar className="h-5 w-5 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{totalBookings}</div>
            <p className="text-xs text-gray-500 mt-1">
              {pendingBookings} pending approval
            </p>
          </CardContent>
        </Card>

        {/* New Leads */}
        <Card className="border-t-4 border-t-green-600">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              New Leads
            </CardTitle>
            <Users className="h-5 w-5 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{newContactsThisWeek}</div>
            <p className="text-xs text-gray-500 mt-1">
              This week • {totalContacts} total
            </p>
          </CardContent>
        </Card>

        {/* Revenue */}
        <Card className="border-t-4 border-t-purple-600">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Revenue (Confirmed)
            </CardTitle>
            <DollarSign className="h-5 w-5 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">
              ${totalRevenue.toLocaleString()}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              From {confirmedBookings.length} confirmed bookings
            </p>
          </CardContent>
        </Card>

        {/* Upcoming Appointments */}
        <Card className="border-t-4 border-t-orange-600">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Upcoming (7 Days)
            </CardTitle>
            <TrendingUp className="h-5 w-5 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">
              {upcomingBookings.length}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Next 7 days
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Appointments List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-blue-600" />
            Upcoming Appointments
          </CardTitle>
        </CardHeader>
        <CardContent>
          {upcomingBookings.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              No upcoming appointments in the next 7 days
            </p>
          ) : (
            <div className="space-y-4">
              {upcomingBookings.map((booking) => (
                <div
                  key={booking.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white font-semibold">
                      {booking.contact.fullName.charAt(0)}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {booking.contact.fullName}
                      </p>
                      <p className="text-sm text-gray-500">
                        {booking.service.name} • {booking.durationMinutes} min
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge
                      variant={
                        booking.status === 'CONFIRMED' ? 'default' : 'secondary'
                      }
                    >
                      {booking.status === 'CONFIRMED' && (
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                      )}
                      {booking.status}
                    </Badge>
                    <p className="text-xs text-gray-500 mt-1">
                      {formatDistanceToNow(new Date(booking.scheduledAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}