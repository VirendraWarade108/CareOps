// src/actions/inventory.actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

/**
 * Response Types
 */
export interface InventoryResponse {
  success: boolean
  message: string
  data?: any
  error?: string
}

/**
 * Get All Inventory Items
 */
export async function getInventory(filters?: {
  lowStockOnly?: boolean
  searchQuery?: string
}): Promise<InventoryResponse> {
  try {
    const user = await requireAuth()

    const items = await prisma.inventoryItem.findMany({
      where: {
        ...(filters?.lowStockOnly && {
          quantityCurrent: {
            lte: prisma.inventoryItem.fields.quantityThreshold,
          },
        }),
        ...(filters?.searchQuery && {
          name: {
            contains: filters.searchQuery,
            mode: 'insensitive',
          },
        }),
      },
      include: {
        managedByUser: {
          select: {
            fullName: true,
            email: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    })

    return {
      success: true,
      message: 'Inventory retrieved',
      data: items,
    }
  } catch (error) {
    console.error('Get inventory error:', error)
    return {
      success: false,
      message: 'Failed to retrieve inventory',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Create Inventory Item
 */
export async function createInventoryItem(data: {
  name: string
  description?: string
  quantityCurrent: number
  quantityThreshold: number
  unit: string
  unitCost: number
}): Promise<InventoryResponse> {
  try {
    const user = await requireAuth()

    // Validate required fields
    if (!data.name || data.name.trim().length < 2) {
      return {
        success: false,
        message: 'Item name is required (minimum 2 characters)',
        error: 'Invalid name',
      }
    }

    if (data.quantityCurrent < 0 || data.quantityThreshold < 0) {
      return {
        success: false,
        message: 'Quantities cannot be negative',
        error: 'Invalid quantity',
      }
    }

    if (data.unitCost < 0) {
      return {
        success: false,
        message: 'Unit cost cannot be negative',
        error: 'Invalid cost',
      }
    }

    const item = await prisma.inventoryItem.create({
      data: {
        name: data.name.trim(),
        description: data.description?.trim() || null,
        quantityCurrent: data.quantityCurrent,
        quantityThreshold: data.quantityThreshold,
        unit: data.unit.trim(),
        unitCost: data.unitCost,
        managedByUserId: user.id,
      },
      include: {
        managedByUser: {
          select: {
            fullName: true,
            email: true,
          },
        },
      },
    })

    revalidatePath('/inventory')
    revalidatePath('/dashboard')

    return {
      success: true,
      message: 'Inventory item created successfully',
      data: item,
    }
  } catch (error) {
    console.error('Create inventory item error:', error)
    return {
      success: false,
      message: 'Failed to create inventory item',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Update Stock Level
 */
export async function updateStock(
  itemId: string,
  adjustment: number,
  action: 'add' | 'remove' | 'set'
): Promise<InventoryResponse> {
  try {
    await requireAuth()

    const item = await prisma.inventoryItem.findUnique({
      where: { id: itemId },
    })

    if (!item) {
      return {
        success: false,
        message: 'Inventory item not found',
        error: 'Not found',
      }
    }

    let newQuantity: number

    switch (action) {
      case 'add':
        newQuantity = item.quantityCurrent + adjustment
        break
      case 'remove':
        newQuantity = item.quantityCurrent - adjustment
        break
      case 'set':
        newQuantity = adjustment
        break
      default:
        return {
          success: false,
          message: 'Invalid action type',
          error: 'Invalid action',
        }
    }

    // Prevent negative stock
    if (newQuantity < 0) {
      return {
        success: false,
        message: 'Stock cannot be negative',
        error: 'Invalid quantity',
      }
    }

    const updatedItem = await prisma.inventoryItem.update({
      where: { id: itemId },
      data: { quantityCurrent: newQuantity },
      include: {
        managedByUser: {
          select: {
            fullName: true,
            email: true,
          },
        },
      },
    })

    // Log stock level changes
    const oldQuantity = item.quantityCurrent
    const wasLowStock = oldQuantity <= item.quantityThreshold
    const isNowLowStock = newQuantity <= item.quantityThreshold

    if (!wasLowStock && isNowLowStock) {
      console.log('⚠️  LOW STOCK ALERT')
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
      console.log(`Item: ${item.name}`)
      console.log(`Current Stock: ${newQuantity} ${item.unit}`)
      console.log(`Threshold: ${item.quantityThreshold} ${item.unit}`)
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    }

    revalidatePath('/inventory')
    revalidatePath('/dashboard')

    return {
      success: true,
      message: `Stock ${action === 'add' ? 'added' : action === 'remove' ? 'removed' : 'updated'} successfully`,
      data: updatedItem,
    }
  } catch (error) {
    console.error('Update stock error:', error)
    return {
      success: false,
      message: 'Failed to update stock',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Update Inventory Item Details
 */
export async function updateInventoryItem(
  itemId: string,
  data: {
    name?: string
    description?: string
    quantityThreshold?: number
    unit?: string
    unitCost?: number
  }
): Promise<InventoryResponse> {
  try {
    await requireAuth()

    const updatedItem = await prisma.inventoryItem.update({
      where: { id: itemId },
      data: {
        ...(data.name && { name: data.name.trim() }),
        ...(data.description !== undefined && { description: data.description?.trim() || null }),
        ...(data.quantityThreshold !== undefined && { quantityThreshold: data.quantityThreshold }),
        ...(data.unit && { unit: data.unit.trim() }),
        ...(data.unitCost !== undefined && { unitCost: data.unitCost }),
      },
      include: {
        managedByUser: {
          select: {
            fullName: true,
            email: true,
          },
        },
      },
    })

    revalidatePath('/inventory')
    revalidatePath('/dashboard')

    return {
      success: true,
      message: 'Inventory item updated successfully',
      data: updatedItem,
    }
  } catch (error) {
    console.error('Update inventory item error:', error)
    return {
      success: false,
      message: 'Failed to update inventory item',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Delete Inventory Item
 */
export async function deleteInventoryItem(itemId: string): Promise<InventoryResponse> {
  try {
    await requireAuth()

    await prisma.inventoryItem.delete({
      where: { id: itemId },
    })

    revalidatePath('/inventory')
    revalidatePath('/dashboard')

    return {
      success: true,
      message: 'Inventory item deleted successfully',
    }
  } catch (error) {
    console.error('Delete inventory item error:', error)
    return {
      success: false,
      message: 'Failed to delete inventory item',
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}