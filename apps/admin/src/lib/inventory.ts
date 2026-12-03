import { z } from "zod";
import type { StockMovementType } from "@prisma/client";

export const stockAdjustmentSchema = z.object({
  productId: z.string().trim().min(1, "Product is required"),
  type: z.enum(["PURCHASE_IN", "SALE_OUT", "ADJUSTMENT", "RETURN_IN"]),
  quantityDelta: z.number().int().refine((n) => n !== 0, {
    message: "Quantity adjustment cannot be 0",
  }),
  notes: z.string().trim().max(300).optional(),
  lowStockThreshold: z.number().int().min(0).optional(),
});

export function computeAvailableStock(
  quantity: number,
  reservedQty: number
): number {
  return Math.max(0, quantity - reservedQty);
}

/**
 * Prevents overselling and negative stock balances during manual adjustments.
 */
export function validateStockAdjustment(input: {
  currentQty: number;
  reservedQty: number;
  delta: number;
}): { valid: boolean; nextQty?: number; error?: string } {
  const nextQty = input.currentQty + input.delta;
  if (nextQty < 0) {
    return {
      valid: false,
      error: "Stock quantity cannot be reduced below 0.",
    };
  }
  if (nextQty < input.reservedQty) {
    return {
      valid: false,
      error: `Cannot reduce stock below reserved quantity (${input.reservedQty} units).`,
    };
  }
  return { valid: true, nextQty };
}

export interface InventoryItemRow {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  brandName: string;
  categoryName: string;
  quantity: number;
  reservedQty: number;
  availableQty: number;
  lowStockThreshold: number;
  warehouseLocation: string | null;
  updatedAt: string;
}

export interface StockMovementRow {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  type: StockMovementType;
  quantityDelta: number;
  balanceAfter: number;
  notes: string | null;
  createdAt: string;
}
