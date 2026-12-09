import { describe, expect, it } from "vitest";
import { computeAvailableStock, validateStockAdjustment } from "../features/catalog/services/inventory";

describe("VRShop1 Inventory & Overselling Guards", () => {
  it("computes available stock safely", () => {
    expect(computeAvailableStock(20, 5)).toBe(15);
    expect(computeAvailableStock(3, 5)).toBe(0);
  });

  it("prevents reducing stock below 0 or below reservedQty", () => {
    expect(
      validateStockAdjustment({ currentQty: 10, reservedQty: 4, delta: -7 })
    ).toEqual({
      valid: false,
      error: "Cannot reduce stock below reserved quantity (4 units).",
    });

    expect(
      validateStockAdjustment({ currentQty: 5, reservedQty: 0, delta: -8 })
    ).toEqual({
      valid: false,
      error: "Stock quantity cannot be reduced below 0.",
    });

    expect(
      validateStockAdjustment({ currentQty: 10, reservedQty: 4, delta: 15 })
    ).toEqual({
      valid: true,
      nextQty: 25,
    });
  });
});
