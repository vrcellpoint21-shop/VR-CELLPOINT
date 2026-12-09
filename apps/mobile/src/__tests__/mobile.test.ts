import { describe, expect, it } from "vitest";
import {
  canViewWholesalePrice,
  getTierLabel,
  validateLoginInput,
  validateMobileNumber,
  validateOtpCode,
} from "../features/auth/services/auth";
import {
  HomeProductCard,
  createEmptyHomePayload,
  filterHomeProducts,
  formatINR,
  getApplicablePrice,
} from "../features/home/services/home";
import { getBottomBarPadding } from "../shared/utils/safe-area";

describe("VRShop1 Mobile Auth & Pricing Guards", () => {
  it("allows wholesale prices strictly for APPROVED_B2B", () => {
    expect(canViewWholesalePrice("APPROVED_B2B")).toBe(true);
    expect(canViewWholesalePrice("B2C")).toBe(false);
    expect(canViewWholesalePrice("B2B_APPLICANT")).toBe(false);
    expect(canViewWholesalePrice("REJECTED_B2B")).toBe(false);
    expect(canViewWholesalePrice("SUSPENDED")).toBe(false);
  });

  it("returns accurate server-verified tier labels", () => {
    expect(getTierLabel("APPROVED_B2B")).toEqual({
      label: "B2B Wholesale",
      isWholesale: true,
    });
    expect(getTierLabel("B2B_APPLICANT")).toEqual({
      label: "B2B Pending (Retail)",
      isWholesale: false,
    });
    expect(getTierLabel("B2C")).toEqual({
      label: "B2C Retail",
      isWholesale: false,
    });
  });

  it("validates email and 10-digit mobile login inputs", () => {
    expect(validateLoginInput("", "secret123").valid).toBe(false);
    expect(validateLoginInput("invalid-id", "secret123").valid).toBe(false);
    expect(validateLoginInput("9876543210", "123").valid).toBe(false);

    expect(validateLoginInput("Shop@VRShop1.com", "secret123")).toEqual({
      valid: true,
      normalizedIdentifier: "shop@vrshop1.com",
    });

    expect(validateLoginInput("98765 43210", "secret123")).toEqual({
      valid: true,
      normalizedIdentifier: "9876543210",
    });
  });
});

describe("VRShop1 Mobile Home Helpers", () => {
  const sampleProduct: HomeProductCard = {
    id: "p1",
    name: "iPhone 14 Pro OLED Display Assembly",
    sku: "VR-IP14P-DSP",
    brand: "Apple",
    category: "Displays",
    compatibility: "iPhone 14 Pro A2890",
    retailPrice: 8500,
    wholesalePrice: 7100,
    stockQty: 12,
  };

  it("never exposes wholesale price to unapproved customers", () => {
    expect(getApplicablePrice(sampleProduct, "B2C")).toBe(8500);
    expect(getApplicablePrice(sampleProduct, "B2B_APPLICANT")).toBe(8500);
    expect(getApplicablePrice(sampleProduct, "APPROVED_B2B")).toBe(7100);
  });

  it("formats INR prices cleanly", () => {
    expect(formatINR(8500)).toBe("₹8,500");
    expect(formatINR(499)).toBe("₹499");
  });

  it("creates an empty backend-ready home payload without hardcoded products", () => {
    const empty = createEmptyHomePayload();
    expect(empty.bestSellers).toEqual([]);
    expect(empty.newArrivals).toEqual([]);
    expect(empty.recentlyViewed).toEqual([]);
    expect(empty.categories).toEqual([]);
  });

  it("filters products by name, SKU, brand, category, or compatibility", () => {
    const list = [sampleProduct];
    expect(filterHomeProducts(list, "VR-IP14P")).toHaveLength(1);
    expect(filterHomeProducts(list, "A2890")).toHaveLength(1);
    expect(filterHomeProducts(list, "Samsung")).toHaveLength(0);
    expect(filterHomeProducts(list, "")).toHaveLength(1);
  });

  it("adjusts bottom bar padding for swipe vs 3-button navigation", () => {
    expect(getBottomBarPadding(0, 8)).toBe(8);
    expect(getBottomBarPadding(16, 8)).toBe(16);
    expect(getBottomBarPadding(48, 8)).toBe(48);
  });

  it("validates 10-digit mobile number and 6-digit OTP inputs", () => {
    expect(validateMobileNumber("9876543210").valid).toBe(true);
    expect(validateMobileNumber("12345").valid).toBe(false);
    expect(validateOtpCode("123456").valid).toBe(true);
    expect(validateOtpCode("123").valid).toBe(false);
  });
});
