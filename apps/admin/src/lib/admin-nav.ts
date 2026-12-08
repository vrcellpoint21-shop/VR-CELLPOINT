export type AdminNavIcon =
  | "dashboard"
  | "customers"
  | "b2b"
  | "categories"
  | "brands"
  | "products"
  | "models"
  | "inventory"
  | "pricing"
  | "orders"
  | "warehouse"
  | "returns"
  | "payments"
  | "promotions"
  | "banners"
  | "shipping"
  | "support"
  | "reports"
  | "auditLogs"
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
      { label: "Categories & Models", href: "/categories", icon: "categories" },
      { label: "Brands", href: "/brands", icon: "brands" },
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
      { label: "Dispatch Queue", href: "/warehouse", icon: "warehouse" },
      { label: "Returns & Refunds", href: "/returns", icon: "returns" },
      { label: "Payments & Shipping", href: "/payments", icon: "payments" },
      { label: "Coupons & Offers", href: "/promotions", icon: "promotions" },
      { label: "Banner Management", href: "/banners", icon: "banners" },
      { label: "Shipping & Couriers", href: "/shipping", icon: "shipping" },
      { label: "Support & RMA", href: "/support", icon: "support" },
      { label: "Reports", href: "/reports", icon: "reports" },
      { label: "Audit Logs", href: "/audit-logs", icon: "auditLogs" },
      { label: "Settings", href: "/settings", icon: "settings" },
    ],
  },
];
