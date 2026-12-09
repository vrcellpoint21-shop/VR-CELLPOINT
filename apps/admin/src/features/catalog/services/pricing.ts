export type PricingTabKey =
  | "quantity"
  | "retail"
  | "wholesale"
  | "groups"
  | "customer_specific";

export interface PricingProductRow {
  id: string;
  sku: string;
  name: string;
  retailPrice: number;
  wholesalePrice: number;
  mrp: number | null;
  taxRate: number;
  minOrderQtyB2B: number;
  tier1Price: number;
  tier2Price: number;
}

export interface CustomerOverrideRow {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  productId: string;
  sku: string;
  productName: string;
  customPrice: number;
  isActive: boolean;
}

export interface PricingSummaryPayload {
  products: PricingProductRow[];
  customerOverrides: CustomerOverrideRow[];
}

/**
 * Computes default quantity-tier wholesale prices from retail and wholesale base prices.
 */
export function computeQuantityTiers(
  retailPrice: number,
  wholesalePrice: number
): { tier1Price: number; tier2Price: number } {
  const baseWholesale = Math.min(retailPrice, wholesalePrice);
  const tier1Price = Math.round(baseWholesale);
  const tier2Price = Math.round(baseWholesale * 0.94);
  return { tier1Price, tier2Price };
}

/**
 * Validates that wholesale price does not exceed retail price and prices are positive.
 */
export function validatePricingUpdate(input: {
  retailPrice: number;
  wholesalePrice: number;
}): { valid: boolean; error?: string } {
  if (!Number.isFinite(input.retailPrice) || input.retailPrice <= 0) {
    return { valid: false, error: "Retail price must be greater than 0." };
  }
  if (!Number.isFinite(input.wholesalePrice) || input.wholesalePrice <= 0) {
    return { valid: false, error: "Wholesale price must be greater than 0." };
  }
  if (input.wholesalePrice > input.retailPrice) {
    return {
      valid: false,
      error: "Wholesale price cannot be higher than retail price.",
    };
  }
  return { valid: true };
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}
