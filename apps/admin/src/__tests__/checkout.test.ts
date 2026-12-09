import { describe, expect, it } from "vitest";
import {
  computeCheckoutTotals,
  resolveServerUnitPrice,
} from "../features/orders/services/checkout";

describe("VRShop1 Server Checkout & Price Revalidation", () => {
  it("resolves retail vs wholesale vs customer-specific price securely", () => {
    expect(
      resolveServerUnitPrice({
        customerType: "B2C",
        retailPrice: 1000,
        wholesalePrice: 750,
      })
    ).toBe(1000);

    expect(
      resolveServerUnitPrice({
        customerType: "B2B_APPLICANT",
        retailPrice: 1000,
        wholesalePrice: 750,
      })
    ).toBe(1000);

    expect(
      resolveServerUnitPrice({
        customerType: "APPROVED_B2B",
        retailPrice: 1000,
        wholesalePrice: 750,
      })
    ).toBe(750);

    expect(
      resolveServerUnitPrice({
        customerType: "APPROVED_B2B",
        retailPrice: 1000,
        wholesalePrice: 750,
        customPrice: 690,
      })
    ).toBe(690);
  });

  it("computes tax and free-shipping threshold accurately", () => {
    expect(
      computeCheckoutTotals({ subtotal: 1000, discountAmount: 0 })
    ).toEqual({
      subtotal: 1000,
      discountAmount: 0,
      taxAmount: 180,
      shippingCharge: 79,
      totalAmount: 1259,
    });

    expect(
      computeCheckoutTotals({ subtotal: 2500, discountAmount: 500 })
    ).toEqual({
      subtotal: 2500,
      discountAmount: 500,
      taxAmount: 360,
      shippingCharge: 0,
      totalAmount: 2360,
    });
  });
});
