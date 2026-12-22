import { CustomerType, canViewWholesalePrice } from "../../auth/services/auth";

export interface HomeProductCard {
  id: string;
  name: string;
  brand: string;
  brandType?: string;
  category: string;
  compatibility: string;
  retailPrice: number;
  wholesalePrice?: number;
  mrp?: number;
  stockQty: number;
  imageUrl?: string;
  imageUrls?: string[];
  description?: string;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  badgeText?: string;
  qualityGrade?: string;
  productType?: string;
  frameType?: string;
  warrantyText?: string;
  deliveryText?: string;
  offerText?: string;
  rating?: string;
  reviewCount?: string;
}

export type BannerPlacement =
  | "HERO_CAROUSEL"
  | "DEAL_STRIP"
  | "MID_SHOWCASE"
  | "SPOTLIGHT"
  | "BOTTOM_PROMO";

export interface HomeBanner {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  imageUrl?: string | null;
  placement?: BannerPlacement;
  targetType?: string | null;
  targetValue?: string | null;
  ctaLabel: string;
}

export interface HomeCategory {
  id: string;
  name: string;
  imageUrl?: string | null;
  iconName: string;
  accentBg: string;
}

export interface HomeBrand {
  id: string;
  name: string;
  logoUrl?: string | null;
  mobileImageUrl?: string | null;
}

export interface HomePayload {
  banners: HomeBanner[];
  categories: HomeCategory[];
  brands: HomeBrand[];
  bestDealsToday?: HomeProductCard[];
  offersOfTheDay?: HomeProductCard[];
  bestSellers: HomeProductCard[];
  newArrivals: HomeProductCard[];
  recentlyViewed: HomeProductCard[];
  wishlistCount: number;
  cartCount: number;
  supportPhone?: string;
}

export const DEFAULT_QUICK_CATEGORIES = [
  "All Parts",
  "Displays",
  "Batteries",
  "Cameras",
  "Charging Ports",
  "Back Glass",
] as const;

export const DEFAULT_FEATURED_CATEGORIES: HomeCategory[] = [
  { id: "displays", name: "Displays", iconName: "smartphone", accentBg: "#DBEAFE" },
  { id: "batteries", name: "Batteries", iconName: "battery", accentBg: "#E6F4EA" },
  { id: "cameras", name: "Cameras", iconName: "camera", accentBg: "#E8F0FE" },
  { id: "charging", name: "Charging", iconName: "zap", accentBg: "#FEF3C7" },
];

export const DEFAULT_BRANDS: HomeBrand[] = [
  { id: "apple", name: "Apple" },
  { id: "samsung", name: "Samsung" },
  { id: "oneplus", name: "OnePlus" },
  { id: "xiaomi", name: "Xiaomi" },
  { id: "vivo", name: "Vivo" },
  { id: "oppo", name: "Oppo" },
  { id: "realme", name: "Realme" },
];

/**
 * Formats an amount in INR without decimal clutter for integer prices.
 */
export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  return `₹${rounded.toLocaleString("en-IN")}`;
}

/**
 * Resolves the applicable customer price based on server-verified customer type.
 * Never exposes wholesalePrice unless customerType === "APPROVED_B2B".
 */
export function getApplicablePrice(
  product: HomeProductCard,
  customerType: CustomerType
): number {
  if (
    canViewWholesalePrice(customerType) &&
    typeof product.wholesalePrice === "number"
  ) {
    return product.wholesalePrice;
  }
  return product.retailPrice;
}

/**
 * Creates a clean backend-ready empty home payload (no hardcoded fake products).
 */
export function createEmptyHomePayload(): HomePayload {
  return {
    banners: [],
    categories: [],
    brands: [],
    bestDealsToday: [],
    offersOfTheDay: [],
    bestSellers: [],
    newArrivals: [],
    recentlyViewed: [],
    wishlistCount: 0,
    cartCount: 0,
  };
}

/**
 * Filters product cards by search query across name, Product ID, brand, category, or compatibility.
 */
export function filterHomeProducts(
  products: HomeProductCard[],
  query: string
): HomeProductCard[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return products;
  }
  return products.filter(
    (item) =>
      item.name.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q) ||
      item.brand.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.compatibility.toLowerCase().includes(q)
  );
}
