// src/components/dashboard/inventory-summary.tsx
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Package, AlertTriangle, CheckCircle2, ArrowRight } from 'lucide-react'
import { getInventory } from '@/actions/inventory.actions'

export async function InventorySummary() {
  const response = await getInventory()
  const items = response.data || []

  // Calculate low stock items
  const lowStockItems = items.filter(
    (item: any) => item.quantityCurrent <= item.quantityThreshold
  )

  const totalItems = items.length
  const lowStockCount = lowStockItems.length
  const isHealthy = lowStockCount === 0 && totalItems > 0

  // Get top 3 low stock items
  const topLowStockItems = lowStockItems.slice(0, 3)

  // Empty state
  if (totalItems === 0) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-gray-400" />
              <CardTitle className="text-lg">Inventory Status</CardTitle>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Package className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 mb-4">No items tracked yet</p>
            <Button size="sm" asChild>
              <Link href="/inventory/new">
                <Package className="mr-2 h-4 w-4" />
                Add First Item
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={`${
      isHealthy 
        ? 'border-l-4 border-l-green-500' 
        : lowStockCount > 0 
        ? 'border-l-4 border-l-red-500' 
        : ''
    }`}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isHealthy ? (
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            ) : lowStockCount > 0 ? (
              <AlertTriangle className="h-5 w-5 text-red-600" />
            ) : (
              <Package className="h-5 w-5 text-blue-600" />
            )}
            <CardTitle className="text-lg">Inventory Status</CardTitle>
          </div>
          <Badge 
            variant={isHealthy ? 'secondary' : lowStockCount > 0 ? 'destructive' : 'default'}
            className="text-xs"
          >
            {isHealthy ? 'Healthy' : `${lowStockCount} Low Stock`}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Summary Stats */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div>
            <p className="text-sm text-gray-600">Total Items</p>
            <p className="text-2xl font-bold text-gray-900">{totalItems}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-600">Below Threshold</p>
            <p className={`text-2xl font-bold ${
              lowStockCount > 0 ? 'text-red-600' : 'text-green-600'
            }`}>
              {lowStockCount}
            </p>
          </div>
        </div>

        {/* Low Stock Items List */}
        {lowStockCount > 0 ? (
          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-700">Items Needing Attention:</p>
            {topLowStockItems.map((item: any) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-100"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-600 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{item.name}</p>
                    <p className="text-xs text-gray-600">
                      Managed by {item.managedByUser?.fullName || 'Unknown'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-red-600">
                    {item.quantityCurrent} {item.unit}
                  </p>
                  <p className="text-xs text-gray-500">
                    Threshold: {item.quantityThreshold}
                  </p>
                </div>
              </div>
            ))}
            {lowStockCount > 3 && (
              <p className="text-xs text-gray-500 text-center pt-1">
                + {lowStockCount - 3} more item{lowStockCount - 3 > 1 ? 's' : ''} below threshold
              </p>
            )}
          </div>
        ) : (
          <div className="p-4 bg-green-50 rounded-lg border border-green-100 text-center">
            <CheckCircle2 className="h-8 w-8 text-green-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-green-900">All Stock Levels Healthy</p>
            <p className="text-xs text-green-700 mt-1">
              Every item is above its threshold
            </p>
          </div>
        )}

        {/* View All Button */}
        <Button 
          variant="outline" 
          className="w-full"
          asChild
        >
          <Link href="/inventory">
            View All Inventory
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}