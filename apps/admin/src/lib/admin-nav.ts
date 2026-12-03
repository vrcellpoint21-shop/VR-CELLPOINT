export type AdminNavIcon =
  | "dashboard"
  | "customers"
  | "b2b"
  | "categories"
  | "products"
  | "models"
  | "inventory"
  | "pricing"
  | "orders"
  | "returns"
  | "payments"
  | "promotions"
  | "reports"
  | "settings";

export interface AdminNavItem {
  label: string;
  href: string;
  icon: AdminNavIcon;
  badgeKey?: "pendingB2B";
}

export interface AdminNavGroup {
  title?: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    items: [{ label: "Dashboard", href: "/", icon: "dashboard" }],
  },
  {
    title: "Customers & B2B",
    items: [
      { label: "Customers", href: "/customers", icon: "customers" },
      {
        label: "B2B Applications",
        href: "/b2b-applications",
        icon: "b2b",
        badgeKey: "pendingB2B",
      },
    ],
  },
  {
    title: "Catalogue",
    items: [
      { label: "Categories & Brands", href: "/categories", icon: "categories" },
      { label: "Products", href: "/products", icon: "products" },
      { label: "Mobile Brands & Models", href: "/models", icon: "models" },
      { label: "Inventory", href: "/inventory", icon: "inventory" },
      { label: "Pricing", href: "/pricing", icon: "pricing" },
    ],
  },
  {
    title: "Operations",
    items: [
      { label: "Orders", href: "/orders", icon: "orders" },
      { label: "Returns & Refunds", href: "/returns", icon: "returns" },
      { label: "Payments & Shipping", href: "/payments", icon: "payments" },
      { label: "Coupons & Banners", href: "/promotions", icon: "promotions" },
      { label: "Reports", href: "/reports", icon: "reports" },
      { label: "Settings", href: "/settings", icon: "settings" },
    ],
  },
];
