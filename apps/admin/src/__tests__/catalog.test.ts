import { describe, expect, it } from "vitest";
import {
  filterWholesalePriceForCustomer,
  productCreateSchema,
  slugify,
} from "../features/catalog/services/catalog";

describe("VRShop1 Catalog Helpers", () => {
  it("slugifies category, brand, and product names cleanly", () => {
    expect(slugify("OLED Displays & Touch!")).toBe("oled-displays-touch");
    expect(slugify("  Apple iPhone 14 Pro  ")).toBe("apple-iphone-14-pro");
  });

  it("enforces wholesalePrice <= retailPrice in productCreateSchema", () => {
    const valid = productCreateSchema.safeParse({
      name: "iPhone 14 Pro OLED Display",
      sku: "vp-ip14p-dsp",
      categoryId: "cat_1",
      brandId: "brand_1",
      retailPrice: 8500,
      wholesalePrice: 7100,
      initialStock: 10,
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.sku).toBe("VP-IP14P-DSP");
    }

    const invalid = productCreateSchema.safeParse({
      name: "iPhone 14 Pro OLED Display",
      sku: "vp-ip14p-dsp",
      categoryId: "cat_1",
      brandId: "brand_1",
      retailPrice: 5000,
      wholesalePrice: 5500,
    });
    expect(invalid.success).toBe(false);
  });

  it("strips wholesalePrice for unauthenticated and unapproved customers", () => {
    expect(filterWholesalePriceForCustomer(7100, null)).toBeUndefined();
    expect(filterWholesalePriceForCustomer(7100, "B2C")).toBeUndefined();
    expect(filterWholesalePriceForCustomer(7100, "B2B_APPLICANT")).toBeUndefined();
    expect(filterWholesalePriceForCustomer(7100, "REJECTED_B2B")).toBeUndefined();
    expect(filterWholesalePriceForCustomer(7100, "SUSPENDED")).toBeUndefined();
    expect(filterWholesalePriceForCustomer(7100, "APPROVED_B2B")).toBe(7100);
  });
});
