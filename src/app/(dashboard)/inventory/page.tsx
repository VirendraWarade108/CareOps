// src/app/(dashboard)/inventory/page.tsx
import { Suspense } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { 
  Package, 
  Plus, 
  Search,
  AlertTriangle,
  Eye
} from 'lucide-react'
import { getInventory } from '@/actions/inventory.actions'
import { StockAdjust } from '@/components/inventory/stock-adjust'

async function InventoryGrid({ searchQuery }: { searchQuery?: string }) {
  const response = await getInventory({
    searchQuery,
  })
  
  const items = response.data || []

  if (items.length === 0) {
    return (
      <div className="text-center py-12">
        <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          {searchQuery ? 'No items found' : 'No inventory items yet'}
        </h3>
        <p className="text-gray-500 mb-6">
          {searchQuery
            ? 'Try a different search term'
            : 'Get started by adding your first inventory item'}
        </p>
        {!searchQuery && (
          <Button asChild>
            <Link href="/inventory/new">
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Link>
          </Button>
        )}
      </div>
    )
  }

  // Calculate low stock count
  const lowStockCount = items.filter(
    (item: any) => item.quantityCurrent <= item.quantityThreshold
  ).length

  return (
    <div className="space-y-6">
      {/* Low Stock Alert */}
      {lowStockCount > 0 && (
        <Card className="border-l-4 border-l-red-600 bg-red-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <div>
                <p className="font-medium text-red-900">
                  {lowStockCount} item{lowStockCount > 1 ? 's' : ''} running low on stock
                </p>
                <p className="text-sm text-red-700">
                  Review and restock items below the threshold
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Inventory Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item: any) => {
          const stockPercentage = (item.quantityCurrent / item.quantityThreshold) * 100
          const isLowStock = item.quantityCurrent <= item.quantityThreshold
          const stockStatus = isLowStock ? 'low' : 'healthy'

          return (
            <Card 
              key={item.id} 
              className={`hover:shadow-md transition-shadow ${
                isLowStock ? 'border-l-4 border-l-red-500' : 'border-l-4 border-l-green-500'
              }`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg font-semibold text-gray-900">
                      {item.name}
                    </CardTitle>
                    {item.description && (
                      <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                        {item.description}
                      </p>
                    )}
                  </div>
                  {isLowStock && (
                    <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 ml-2" />
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Stock Level */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Current Stock</span>
                    <span className={`font-semibold ${
                      isLowStock ? 'text-red-600' : 'text-green-600'
                    }`}>
                      {item.quantityCurrent} {item.unit}
                    </span>
                  </div>
                  
                  {/* Progress Bar */}
                  <Progress 
                    value={Math.min(stockPercentage, 100)} 
                    className="h-2"
                    indicatorClassName={isLowStock ? 'bg-red-600' : 'bg-green-600'}
                  />
                  
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>Threshold: {item.quantityThreshold} {item.unit}</span>
                    <Badge 
                      variant={isLowStock ? 'destructive' : 'secondary'}
                      className="text-xs"
                    >
                      {stockStatus === 'low' ? 'Low Stock' : 'Healthy'}
                    </Badge>
                  </div>
                </div>

                {/* Item Details */}
                <div className="pt-3 border-t border-gray-100 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Unit Cost</span>
                    <span className="font-medium">${item.unitCost.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Total Value</span>
                    <span className="font-medium">
                      ${(item.quantityCurrent * item.unitCost).toFixed(2)}
                    </span>
                  </div>
                  {item.managedByUser && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Managed By</span>
                      <span className="text-gray-900 text-xs truncate max-w-[150px]">
                        {item.managedByUser.fullName}
                      </span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-3 space-y-2">
                  {/* Stock Adjustment Controls */}
                  <StockAdjust 
                    itemId={item.id}
                    currentStock={item.quantityCurrent}
                    unit={item.unit}
                  />
                  
                  {/* View Details Button */}
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full"
                    asChild
                  >
                    <Link href={`/inventory/${item.id}`}>
                      <Eye className="mr-2 h-4 w-4" />
                      View Details
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: { search?: string }
}) {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Inventory</h1>
          <p className="text-gray-500 mt-1">
            Track and manage your stock levels
          </p>
        </div>
        <Button asChild>
          <Link href="/inventory/new">
            <Plus className="mr-2 h-4 w-4" />
            Add Item
          </Link>
        </Button>
      </div>

      {/* Search Bar */}
      <Card>
        <CardContent className="p-4">
          <form action="/inventory" method="get" className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              name="search"
              placeholder="Search inventory by name..."
              defaultValue={searchParams.search}
              className="pl-10"
            />
          </form>
        </CardContent>
      </Card>

      {/* Inventory Grid */}
      <Suspense 
        fallback={
          <div className="text-center py-12">
            <Package className="h-12 w-12 text-gray-400 mx-auto mb-4 animate-pulse" />
            <p className="text-gray-500">Loading inventory...</p>
          </div>
        }
      >
        <InventoryGrid searchQuery={searchParams.search} />
      </Suspense>
    </div>
  )
}