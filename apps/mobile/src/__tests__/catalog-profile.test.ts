import { describe, expect, it } from "vitest";
import { sortCatalogProducts } from "../features/catalog/services/catalog";
import { HomeProductCard } from "../features/home/services/home";

describe("VRShop1 Mobile Catalog Sorting", () => {
  const products: HomeProductCard[] = [
    {
      id: "VR-APP-BAT-00001",
      name: "Battery A",
      brand: "Apple",
      category: "Batteries",
      compatibility: "iPhone 13",
      retailPrice: 2000,
      wholesalePrice: 1500,
      stockQty: 5,
    },
    {
      id: "VR-SAM-DSP-00002",
      name: "Display B",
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
    expect(asc[0].id).toBe("VR-APP-BAT-00001");

    const desc = sortCatalogProducts(products, "price_desc", "APPROVED_B2B");
    expect(desc[0].id).toBe("VR-SAM-DSP-00002");
  });
});
