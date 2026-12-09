import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";

export async function GET() {
  try {
    const guard = await requireAdminSession("reports.read");
    if (!guard.ok) return guard.response;
    const [
      totalCustomers,
      b2cCount,
      b2bApprovedCount,
      orders,
      lowStockItems,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.customer.count(),
      prisma.customer.count({ where: { customerType: "B2C" } }),
      prisma.customer.count({ where: { customerType: "APPROVED_B2B" } }),
      prisma.order.findMany({
        select: {
          totalAmount: true,
          customerTypeSnapshot: true,
          paymentStatus: true,
        },
      }),
      prisma.inventory.findMany({
        include: { product: { select: { sku: true, name: true } } },
        take: 100,
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
    ]);

    const totalRevenue = orders
      .filter((o) => o.paymentStatus === "SUCCESS")
      .reduce((sum, o) => sum + Number(o.totalAmount), 0);

    const b2bRevenue = orders
      .filter(
        (o) =>
          o.paymentStatus === "SUCCESS" &&
          o.customerTypeSnapshot === "APPROVED_B2B"
      )
      .reduce((sum, o) => sum + Number(o.totalAmount), 0);

    const lowStock = lowStockItems.filter(
      (i) => i.quantity - i.reservedQty <= i.lowStockThreshold
    );

    return NextResponse.json({
      summary: {
        totalCustomers,
        b2cCount,
        b2bApprovedCount,
        totalOrders: orders.length,
        totalRevenue,
        b2bRevenue,
        b2cRevenue: totalRevenue - b2bRevenue,
        lowStockCount: lowStock.length,
      },
      auditLogs: recentAuditLogs.map((log) => ({
        id: log.id,
        actorType: log.actorType,
        actorId: log.actorId,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        createdAt: log.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Failed to generate reports:", error);
    return NextResponse.json(
      { error: "Unable to load reports." },
      { status: 500 }
    );
  }
}
