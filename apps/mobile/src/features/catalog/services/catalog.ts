import { CustomerType } from "../../auth/services/auth";
import { HomeProductCard, getApplicablePrice } from "../../home/services/home";

export type CatalogSortOption = "newest" | "price_asc" | "price_desc";

export interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault: boolean;
}

export function sortCatalogProducts(
  products: HomeProductCard[],
  sortBy: CatalogSortOption,
  customerType: CustomerType
): HomeProductCard[] {
  const copy = [...products];
  if (sortBy === "price_asc") {
    return copy.sort(
      (a, b) =>
        getApplicablePrice(a, customerType) - getApplicablePrice(b, customerType)
    );
  }
  if (sortBy === "price_desc") {
    return copy.sort(
      (a, b) =>
        getApplicablePrice(b, customerType) - getApplicablePrice(a, customerType)
    );
  }
  return copy;
}
