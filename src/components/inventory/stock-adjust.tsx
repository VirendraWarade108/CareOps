// src/components/inventory/stock-adjust.tsx
'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Minus, Plus, Loader2 } from 'lucide-react'
import { updateStock } from '@/actions/inventory.actions'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

interface StockAdjustProps {
  itemId: string
  currentStock: number
  unit: string
}

export function StockAdjust({ itemId, currentStock, unit }: StockAdjustProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [optimisticStock, setOptimisticStock] = useState(currentStock)

  const handleAdjustStock = (action: 'add' | 'remove') => {
    // Prevent going below zero
    if (action === 'remove' && optimisticStock <= 0) {
      toast.error('Stock cannot be negative')
      return
    }

    // Optimistic UI update
    const newStock = action === 'add' ? optimisticStock + 1 : optimisticStock - 1
    setOptimisticStock(newStock)

    startTransition(async () => {
      const response = await updateStock(itemId, 1, action)

      if (response.success) {
        toast.success(response.message)
        router.refresh()
      } else {
        // Revert optimistic update on error
        setOptimisticStock(currentStock)
        toast.error(response.message || 'Failed to update stock')
      }
    })
  }

  return (
    <div className="flex items-center justify-center gap-3">
      <Button
        variant="outline"
        size="sm"
        onClick={() => handleAdjustStock('remove')}
        disabled={isPending || optimisticStock <= 0}
        className="h-8 w-8 p-0"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Minus className="h-4 w-4" />
        )}
      </Button>

      <div className="min-w-[80px] text-center">
        <p className="text-lg font-semibold text-gray-900">
          {optimisticStock}
        </p>
        <p className="text-xs text-gray-500">{unit}</p>
      </div>

      <Button
        variant="outline"
        size="sm"
        onClick={() => handleAdjustStock('add')}
        disabled={isPending}
        className="h-8 w-8 p-0"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Plus className="h-4 w-4" />
        )}
      </Button>
    </div>
  )
}