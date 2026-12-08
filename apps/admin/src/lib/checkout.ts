import { z } from "zod";
import crypto from "crypto";
import type { CustomerType } from "@prisma/client";

export const checkoutRequestSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(1000),
      })
    )
    .min(1, "Cart must contain at least one item"),
  shippingAddress: z.object({
    recipientName: z.string().trim().min(2),
    phone: z.string().trim().regex(/^\d{10}$/),
    line1: z.string().trim().min(3),
    city: z.string().trim().min(2),
    state: z.string().trim().min(2),
    postalCode: z.string().trim().regex(/^\d{6}$/),
  }),
  couponCode: z.string().trim().optional().nullable(),
  paymentMethod: z.enum(["CASHFREE_UPI", "CASHFREE_CARD", "CASHFREE_NETBANKING", "COD"]).default("CASHFREE_UPI"),
});

/**
 * Resolves authoritative server-side unit price for a product.
 * Never trusts client-supplied prices (PRD §4.12).
 */
export function resolveServerUnitPrice(params: {
  customerType: CustomerType;
  retailPrice: number;
  wholesalePrice: number;
  customPrice?: number | null;
}): number {
  if (
    typeof params.customPrice === "number" &&
    Number.isFinite(params.customPrice) &&
    params.customPrice > 0
  ) {
    return params.customPrice;
  }
  if (params.customerType === "APPROVED_B2B") {
    return params.wholesalePrice;
  }
  return params.retailPrice;
}

export function computeCheckoutTotals(params: {
  subtotal: number;
  discountAmount: number;
  taxRatePercent?: number;
  shippingThreshold?: number;
  flatShipping?: number;
}): {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  shippingCharge: number;
  totalAmount: number;
} {
  const subtotal = Math.max(0, Math.round(params.subtotal * 100) / 100);
  const discountAmount = Math.min(
    subtotal,
    Math.max(0, Math.round(params.discountAmount * 100) / 100)
  );
  const taxable = Math.max(0, subtotal - discountAmount);
  const taxRate = params.taxRatePercent ?? 18;
  const taxAmount = Math.round(((taxable * taxRate) / 100) * 100) / 100;
  const threshold = params.shippingThreshold ?? 1999;
  const flatShipping = params.flatShipping ?? 79;
  const shippingCharge = taxable >= threshold || taxable === 0 ? 0 : flatShipping;
  const totalAmount = Math.round((taxable + taxAmount + shippingCharge) * 100) / 100;

  return {
    subtotal,
    discountAmount,
    taxAmount,
    shippingCharge,
    totalAmount,
  };
}

export function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `VR-${y}${m}${d}-${rand}`;
}
