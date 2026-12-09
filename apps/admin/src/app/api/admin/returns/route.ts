import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";

export async function GET() {
  try {
    const guard = await requireAdminSession("returns.read");
    if (!guard.ok) return guard.response;
    const orders = await prisma.order.findMany({
      where: {
        status: { in: ["CANCELLED", "RETURNED"] },
      },
      include: {
        customer: { select: { fullName: true, email: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 100,
    });

    return NextResponse.json({
      returns: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.customer.fullName,
        customerEmail: o.customer.email,
        totalAmount: Number(o.totalAmount),
        status: o.status,
        paymentStatus: o.paymentStatus,
        updatedAt: o.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Failed to fetch returns:", error);
    return NextResponse.json(
      { error: "Unable to load returns & cancellations." },
      { status: 500 }
    );
  }
}
