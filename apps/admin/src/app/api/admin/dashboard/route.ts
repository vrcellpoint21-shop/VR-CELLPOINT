import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import {
  DashboardData,
  createEmptyDashboardData,
} from "@/features/dashboard/services/dashboard";

export async function GET() {
  try {
    const guard = await requireAdminSession("dashboard.read");
    if (!guard.ok) return guard.response;
    const [
      totalCustomers,
      b2cCustomers,
      b2bCustomers,
      pendingB2BApprovals,
      totalProducts,
      totalBrands,
      orders,
      inventories,
      recentOrders,
      pendingB2BApps,
    ] = await Promise.all([
      prisma.customer.count(),
      prisma.customer.count({ where: { customerType: "B2C" } }),
      prisma.customer.count({ where: { customerType: "APPROVED_B2B" } }),
      prisma.b2BApplication.count({
        where: { status: { in: ["PENDING", "UNDER_REVIEW"] } },
      }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.brand.count({ where: { isActive: true } }),
      prisma.order.findMany({
        select: {
          totalAmount: true,
          status: true,
          paymentStatus: true,
        },
      }),
      prisma.inventory.findMany({
        include: { product: { select: { id: true, sku: true, name: true } } },
        take: 100,
      }),
      prisma.order.findMany({
        include: {
          customer: { select: { fullName: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      prisma.b2BApplication.findMany({
        where: { status: { in: ["PENDING", "UNDER_REVIEW"] } },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
    ]);

    const totalRevenue = orders
      .filter((o) => o.paymentStatus === "SUCCESS")
      .reduce((sum, o) => sum + Number(o.totalAmount), 0);

    const lowStockAlerts = inventories
      .filter((i) => i.quantity - i.reservedQty <= i.lowStockThreshold)
      .slice(0, 6)
      .map((i) => ({
        id: i.product.id,
        name: i.product.name,
        sku: i.product.sku,
        availableStock: Math.max(0, i.quantity - i.reservedQty),
      }));

    const totalOrders = orders.length;
    const deliveredCount = orders.filter((o) => o.status === "DELIVERED").length;
    const activeCount = orders.filter((o) =>
      ["CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY"].includes(
        o.status
      )
    ).length;
    const pendingCount = orders.filter((o) => o.status === "PENDING").length;
    const cancelledCount = orders.filter((o) =>
      ["CANCELLED", "RETURNED"].includes(o.status)
    ).length;

    const pct = (count: number) =>
      totalOrders === 0 ? 0 : Math.round((count / totalOrders) * 100);

    const base = createEmptyDashboardData();
    const data: DashboardData = {
      ...base,
      kpis: {
        totalRevenue,
        totalOrders,
        totalCustomers,
        b2cCustomers,
        b2bCustomers,
        pendingB2BApprovals,
        totalProducts,
        totalBrands,
        lowStockProducts: lowStockAlerts.length,
        pendingOrders: pendingCount,
      },
      orderStats: [
        {
          label: "Delivered",
          count: deliveredCount,
          percentage: pct(deliveredCount),
          tone: "success",
        },
        {
          label: "In Transit / Processing",
          count: activeCount,
          percentage: pct(activeCount),
          tone: "primary",
        },
        {
          label: "Pending",
          count: pendingCount,
          percentage: pct(pendingCount),
          tone: "warning",
        },
        {
          label: "Cancelled / Returned",
          count: cancelledCount,
          percentage: pct(cancelledCount),
          tone: "error",
        },
      ],
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.customer.fullName,
        customerType:
          o.customerTypeSnapshot === "APPROVED_B2B" ? "B2B" : "B2C",
        amount: Number(o.totalAmount),
        status: o.status,
      })),
      lowStockAlerts,
      pendingB2BApplications: pendingB2BApps.map((app) => ({
        id: app.id,
        businessName: app.businessName,
        gstNumber: app.gstNumber,
      })),
      updatedAt: new Date().toISOString(),
    };

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error("Dashboard API error:", error);
    return NextResponse.json(
      { error: "Unable to load dashboard metrics." },
      { status: 500 }
    );
  }
}
