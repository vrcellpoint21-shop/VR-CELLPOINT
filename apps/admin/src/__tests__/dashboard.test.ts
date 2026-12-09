import { describe, expect, it, vi } from "vitest";

vi.mock("@/shared/security/admin-guard", () => ({
  requireAdminSession: vi.fn().mockResolvedValue({
    ok: true,
    session: { sub: "admin-1", roleSlug: "super_admin", permissions: ["*"] },
  }),
}));

vi.mock("@/shared/db/prisma", () => ({
  prisma: {
    customer: { count: vi.fn().mockResolvedValue(0) },
    b2BApplication: {
      count: vi.fn().mockResolvedValue(0),
      findMany: vi.fn().mockResolvedValue([]),
    },
    product: { count: vi.fn().mockResolvedValue(0) },
    brand: { count: vi.fn().mockResolvedValue(0) },
    order: { findMany: vi.fn().mockResolvedValue([]) },
    inventory: { findMany: vi.fn().mockResolvedValue([]) },
  },
}));
import { ADMIN_NAV_GROUPS } from "../shared/config/admin-nav";
import {
  createEmptyDashboardData,
  filterRecentOrders,
  formatINR,
  type RecentOrderRow,
} from "../features/dashboard/services/dashboard";
import { GET as getDashboard } from "../app/api/admin/dashboard/route";

describe("Dashboard helpers", () => {
  it("formats INR amounts using Indian numbering system", () => {
    expect(formatINR(0)).toBe("₹0");
    expect(formatINR(11499)).toBe("₹11,499");
    expect(formatINR(1842650)).toBe("₹18,42,650");
  });

  it("creates a valid zeroed database-ready dashboard payload", () => {
    const data = createEmptyDashboardData();
    expect(data.kpis.totalRevenue).toBe(0);
    expect(data.kpis.totalOrders).toBe(0);
    expect(data.salesSeries).toHaveLength(7);
    expect(data.salesSeries.map((d) => d.day)).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ]);
    expect(data.orderStats).toHaveLength(4);
    expect(data.recentOrders).toEqual([]);
    expect(data.lowStockAlerts).toEqual([]);
    expect(data.pendingB2BApplications).toEqual([]);
    expect(data.updatedAt).toBe("");
  });

  it("filters recent orders by order number, customer, type, and status", () => {
    const sample: RecentOrderRow[] = [
      {
        id: "1",
        orderNumber: "#VP-90421",
        customerName: "Apex Mobile Care",
        customerType: "B2B",
        amount: 42800,
        status: "PROCESSING",
      },
      {
        id: "2",
        orderNumber: "#VP-90420",
        customerName: "Rohan Deshmukh",
        customerType: "B2C",
        amount: 11499,
        status: "DELIVERED",
      },
    ];

    expect(filterRecentOrders(sample, "")).toHaveLength(2);
    expect(filterRecentOrders(sample, "  apex ")).toHaveLength(1);
    expect(filterRecentOrders(sample, "#VP-90420")[0].id).toBe("2");
    expect(filterRecentOrders(sample, "b2b")[0].id).toBe("1");
    expect(filterRecentOrders(sample, "delivered")[0].id).toBe("2");
    expect(filterRecentOrders(sample, "nonexistent")).toHaveLength(0);
  });
});

describe("Admin navigation configuration", () => {
  it("contains unique, well-formed routes for every sidebar item", () => {
    const items = ADMIN_NAV_GROUPS.flatMap((g) => g.items);
    const hrefs = items.map((i) => i.href);
    expect(items.length).toBe(19);
    expect(hrefs).toContain("/employees");
    expect(hrefs).not.toContain("/audit-logs");
    expect(hrefs).not.toContain("/shipping");
    expect(hrefs).toContain("/support");
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const item of items) {
      expect(item.href.startsWith("/")).toBe(true);
      expect(item.label.trim().length).toBeGreaterThan(0);
    }
  });
});

describe("GET /api/admin/dashboard", () => {
  it("returns 200 OK with valid dashboard structure", async () => {
    const res = await getDashboard();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty("kpis");
    expect(body).toHaveProperty("salesSeries");
    expect(body).toHaveProperty("orderStats");
    expect(Array.isArray(body.recentOrders)).toBe(true);
  });
});
