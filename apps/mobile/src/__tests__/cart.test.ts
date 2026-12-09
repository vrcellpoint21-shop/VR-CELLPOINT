import { describe, expect, it } from "vitest";
import { calculateCartTotals, validateDeliveryAddress } from "../features/cart/services/cart";
import { HomeProductCard } from "../features/home/services/home";

describe("VRShop1 Mobile Cart & Checkout Helpers", () => {
  const sampleProduct: HomeProductCard = {
    id: "p1",
    name: "Galaxy S23 Ultra Display",
    sku: "VP-S23U-DSP",
    brand: "Samsung",
    category: "Displays",
    compatibility: "Galaxy S23 Ultra",
    retailPrice: 11000,
    wholesalePrice: 9000,
    stockQty: 5,
  };

  it("uses retail price for B2C and wholesale price for APPROVED_B2B", () => {
    const b2cTotals = calculateCartTotals({
      items: [{ product: sampleProduct, quantity: 1 }],
      customerType: "B2C",
    });
    expect(b2cTotals.subtotal).toBe(11000);
    expect(b2cTotals.shippingCharge).toBe(0);

    const b2bTotals = calculateCartTotals({
      items: [{ product: sampleProduct, quantity: 1 }],
      customerType: "APPROVED_B2B",
    });
    expect(b2bTotals.subtotal).toBe(9000);
  });

  it("validates delivery address fields", () => {
    expect(
      validateDeliveryAddress({
        recipientName: "Sai Repair Hub",
        phone: "9876543210",
        line1: "Shop 4, FC Road",
        city: "Pune",
        state: "Maharashtra",
        postalCode: "411004",
      }).valid
    ).toBe(true);

    expect(
      validateDeliveryAddress({
        recipientName: "Sai Repair Hub",
        phone: "123",
        line1: "Shop 4, FC Road",
        city: "Pune",
        state: "Maharashtra",
        postalCode: "411004",
      }).valid
    ).toBe(false);
  });
});
