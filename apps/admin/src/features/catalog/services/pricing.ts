export type PricingTabKey = "retail" | "wholesale";

export interface PricingProductRow {
  id: string;
  name: string;
  retailPrice: number;
  wholesalePrice: number;
  mrp: number | null;
  taxRate: number;
  minOrderQtyB2B: number;
}

export interface PricingSummaryPayload {
  products: PricingProductRow[];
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
