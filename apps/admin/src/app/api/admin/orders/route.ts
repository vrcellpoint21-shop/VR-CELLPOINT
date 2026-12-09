import { NextResponse } from "next/server";
import type { OrderStatus } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import { canTransitionOrderStatus } from "@/features/orders/services/orders";

export async function GET() {
  try {
    const guard = await requireAdminSession("orders.read");
    if (!guard.ok) return guard.response;
    const orders = await prisma.order.findMany({
      include: {
        customer: { select: { fullName: true, email: true } },
        items: { select: { quantity: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({
      orders: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.customer.fullName,
        customerEmail: o.customer.email,
        customerTypeSnapshot: o.customerTypeSnapshot,
        itemCount: o.items.reduce((sum, i) => sum + i.quantity, 0),
        totalAmount: Number(o.totalAmount),
        status: o.status,
        paymentStatus: o.paymentStatus,
        createdAt: o.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Failed to fetch orders:", error);
    return NextResponse.json(
      { error: "Unable to load orders." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const guard = await requireAdminSession("orders.write");
    if (!guard.ok) return guard.response;
    const body = (await request.json()) as {
      orderId?: string;
      status?: OrderStatus;
      notes?: string;
    };

    if (!body.orderId || !body.status) {
      return NextResponse.json(
        { error: "orderId and status are required." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: body.orderId },
        include: { items: true },
      });
      if (!order) {
        return { error: "Order not found.", status: 404 as const };
      }

      if (!canTransitionOrderStatus(order.status, body.status!)) {
        return {
          error: `Cannot transition order from ${order.status} to ${body.status}.`,
          status: 400 as const,
        };
      }

      const updated = await tx.order.update({
        where: { id: order.id },
        data: { status: body.status },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status: body.status!,
          notes: body.notes ?? `Status updated to ${body.status}`,
        },
      });

      if (body.status === "CANCELLED" && order.status !== "CANCELLED") {
        for (const item of order.items) {
          const inv = await tx.inventory.findUnique({
            where: { productId: item.productId },
          });
          if (inv && inv.reservedQty > 0) {
            const releaseQty = Math.min(inv.reservedQty, item.quantity);
            await tx.inventory.update({
              where: { id: inv.id },
              data: { reservedQty: inv.reservedQty - releaseQty },
            });
            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                type: "RELEASE",
                quantityDelta: releaseQty,
                balanceAfter: inv.quantity - (inv.reservedQty - releaseQty),
                referenceType: "ORDER_CANCEL",
                referenceId: order.id,
                notes: `Released reservation for cancelled order ${order.orderNumber}`,
              },
            });
          }
        }
      }

      return { updated, status: 200 as const };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({ order: result.updated });
  } catch (error) {
    console.error("Failed to update order status:", error);
    return NextResponse.json(
      { error: "Unable to update order status." },
      { status: 500 }
    );
  }
}
