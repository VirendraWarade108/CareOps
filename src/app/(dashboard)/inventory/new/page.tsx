// src/app/(dashboard)/inventory/new/page.tsx
'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { ArrowLeft, Loader2, Package, CheckCircle2 } from 'lucide-react'
import { createInventoryItem } from '@/actions/inventory.actions'
import { toast } from 'sonner'
import Link from 'next/link'

export default function NewInventoryItemPage() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Form state
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [unit, setUnit] = useState('')
  const [unitCost, setUnitCost] = useState('')
  const [quantityCurrent, setQuantityCurrent] = useState('')
  const [quantityThreshold, setQuantityThreshold] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    // Validation
    if (!name.trim() || name.trim().length < 2) {
      setError('Item name is required (minimum 2 characters)')
      return
    }

    if (!unit.trim()) {
      setError('Unit is required (e.g., Bottles, Boxes, Liters)')
      return
    }

    const parsedUnitCost = parseFloat(unitCost)
    if (isNaN(parsedUnitCost) || parsedUnitCost < 0) {
      setError('Unit cost must be a valid positive number')
      return
    }

    const parsedCurrentStock = parseInt(quantityCurrent)
    if (isNaN(parsedCurrentStock) || parsedCurrentStock < 0) {
      setError('Current stock must be a valid positive number')
      return
    }

    const parsedThreshold = parseInt(quantityThreshold)
    if (isNaN(parsedThreshold) || parsedThreshold < 0) {
      setError('Low stock threshold must be a valid positive number')
      return
    }

    startTransition(async () => {
      const response = await createInventoryItem({
        name: name.trim(),
        description: description.trim() || undefined,
        unit: unit.trim(),
        unitCost: parsedUnitCost,
        quantityCurrent: parsedCurrentStock,
        quantityThreshold: parsedThreshold,
      })

      if (response.success) {
        setSuccess(true)
        toast.success('Inventory item created successfully!')
        setTimeout(() => {
          router.push('/inventory')
          router.refresh()
        }, 1500)
      } else {
        setError(response.message || 'Failed to create inventory item')
        toast.error(response.message || 'Failed to create inventory item')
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
                Item Added! 🎉
              </h3>
              <p className="text-gray-600">
                The inventory item has been created successfully. Redirecting...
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
        <Link href="/inventory">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Inventory
        </Link>
      </Button>

      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Add Inventory Item</h1>
        <p className="text-gray-500 mt-1">
          Create a new item to track in your inventory
        </p>
      </div>

      {/* Form Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
              <Package className="h-6 w-6 text-white" />
            </div>
            <div>
              <CardTitle>Item Details</CardTitle>
              <CardDescription>
                Fill in the information below to add a new inventory item
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Error Alert */}
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Item Name */}
            <div className="space-y-2">
              <Label htmlFor="name">
                Item Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                placeholder="e.g., Surgical Gloves, Shampoo Bottles, Paper Towels"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isPending}
                required
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                placeholder="Add any additional details about this item..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isPending}
                rows={3}
              />
            </div>

            {/* Unit and Unit Cost */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="unit">
                  Unit <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="unit"
                  placeholder="e.g., Bottles, Boxes, Liters"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  disabled={isPending}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="unitCost">
                  Unit Cost <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                    $
                  </span>
                  <Input
                    id="unitCost"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={unitCost}
                    onChange={(e) => setUnitCost(e.target.value)}
                    disabled={isPending}
                    className="pl-7"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Current Stock and Threshold */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="quantityCurrent">
                  Current Stock <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="quantityCurrent"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={quantityCurrent}
                  onChange={(e) => setQuantityCurrent(e.target.value)}
                  disabled={isPending}
                  required
                />
                <p className="text-xs text-gray-500">Initial quantity in stock</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantityThreshold">
                  Low Stock Threshold <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="quantityThreshold"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={quantityThreshold}
                  onChange={(e) => setQuantityThreshold(e.target.value)}
                  disabled={isPending}
                  required
                />
                <p className="text-xs text-gray-500">Alert when stock reaches this level</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                asChild
                disabled={isPending}
              >
                <Link href="/inventory">Cancel</Link>
              </Button>
              <Button
                type="submit"
                size="lg"
                className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                disabled={isPending}
              >
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Item...
                  </>
                ) : (
                  <>
                    <Package className="mr-2 h-4 w-4" />
                    Create Item
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}