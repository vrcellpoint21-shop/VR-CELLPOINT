import { describe, expect, it } from "vitest";
import { sortCatalogProducts } from "../features/catalog/services/catalog";
import { HomeProductCard } from "../features/home/services/home";

describe("VRShop1 Mobile Catalog Sorting", () => {
  const products: HomeProductCard[] = [
    {
      id: "1",
      name: "Battery A",
      sku: "BAT-1",
      brand: "Apple",
      category: "Batteries",
      compatibility: "iPhone 13",
      retailPrice: 2000,
      wholesalePrice: 1500,
      stockQty: 5,
    },
    {
      id: "2",
      name: "Display B",
      sku: "DSP-1",
      brand: "Samsung",
      category: "Displays",
      compatibility: "S23",
      retailPrice: 9000,
      wholesalePrice: 7000,
      stockQty: 3,
    },
  ];

  it("sorts by applicable retail vs wholesale price", () => {
    const asc = sortCatalogProducts(products, "price_asc", "B2C");
    expect(asc[0].id).toBe("1");

    const desc = sortCatalogProducts(products, "price_desc", "APPROVED_B2B");
    expect(desc[0].id).toBe("2");
  });
});
