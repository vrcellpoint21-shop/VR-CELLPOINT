export interface DashboardKpis {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  b2cCustomers: number;
  b2bCustomers: number;
  pendingB2BApprovals: number;
  totalProducts: number;
  totalBrands: number;
  lowStockProducts: number;
  pendingOrders: number;
}

export interface SalesDayPoint {
  day: string;
  b2bRevenue: number;
  b2cRevenue: number;
}

export interface OrderStatItem {
  label: string;
  count: number;
  percentage: number;
  tone: "success" | "primary" | "warning" | "error";
}

export interface RecentOrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerType: "B2B" | "B2C";
  amount: number;
  status:
    | "PENDING"
    | "CONFIRMED"
    | "PROCESSING"
    | "PACKED"
    | "SHIPPED"
    | "OUT_FOR_DELIVERY"
    | "DELIVERED"
    | "CANCELLED"
    | "RETURNED";
}

export interface LowStockAlertItem {
  id: string;
  name: string;
  sku: string;
  availableStock: number;
}

export interface PendingB2BItem {
  id: string;
  businessName: string;
  gstNumber: string | null;
}

export interface DashboardData {
  kpis: DashboardKpis;
  salesSeries: SalesDayPoint[];
  orderStats: OrderStatItem[];
  recentOrders: RecentOrderRow[];
  lowStockAlerts: LowStockAlertItem[];
  pendingB2BApplications: PendingB2BItem[];
  updatedAt: string;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function createEmptyDashboardData(): DashboardData {
  return {
    kpis: {
      totalRevenue: 0,
      totalOrders: 0,
      totalCustomers: 0,
      b2cCustomers: 0,
      b2bCustomers: 0,
      pendingB2BApprovals: 0,
      totalProducts: 0,
      totalBrands: 0,
      lowStockProducts: 0,
      pendingOrders: 0,
    },
    salesSeries: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
      (day) => ({
        day,
        b2bRevenue: 0,
        b2cRevenue: 0,
      })
    ),
    orderStats: [
      { label: "Delivered", count: 0, percentage: 0, tone: "success" },
      { label: "Shipped", count: 0, percentage: 0, tone: "primary" },
      { label: "Processing & Pending", count: 0, percentage: 0, tone: "warning" },
      { label: "Cancelled / Returned", count: 0, percentage: 0, tone: "error" },
    ],
    recentOrders: [],
    lowStockAlerts: [],
    pendingB2BApplications: [],
    updatedAt: "",
  };
}

export function filterRecentOrders(
  orders: RecentOrderRow[],
  query: string
): RecentOrderRow[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return orders;
  return orders.filter(
    (order) =>
      order.orderNumber.toLowerCase().includes(normalized) ||
      order.customerName.toLowerCase().includes(normalized) ||
      order.customerType.toLowerCase().includes(normalized) ||
      order.status.toLowerCase().includes(normalized)
  );
}
