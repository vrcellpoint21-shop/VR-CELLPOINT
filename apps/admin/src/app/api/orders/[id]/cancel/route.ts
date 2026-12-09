import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { verifyCustomerToken } from "@/shared/security/auth-security";
import { canTransitionOrderStatus } from "@/features/orders/services/orders";

const cancelSchema = z.object({
  reason: z.string().trim().min(3, "Cancellation reason is required."),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const verified = await verifyCustomerToken(token, "access");
    if (!verified) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const { id } = await context.params;
    const raw = await request.json().catch(() => null);
    const parsed = cancelSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Cancellation reason is required." },
        { status: 400 }
      );
    }

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id }, { orderNumber: id }],
        customerId: verified.sub,
      },
      include: {
        items: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (order.status === "CANCELLED") {
      return NextResponse.json({ order });
    }

    if (!canTransitionOrderStatus(order.status, "CANCELLED")) {
      return NextResponse.json(
        { error: `Order in status ${order.status} cannot be cancelled.` },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const nextPaymentStatus =
        order.paymentStatus === "INITIATED" || order.paymentStatus === "PENDING"
          ? "FAILED"
          : order.paymentStatus;

      const o = await tx.order.update({
        where: { id: order.id },
        data: {
          status: "CANCELLED",
          paymentStatus: nextPaymentStatus,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status: "CANCELLED",
          notes: parsed.data.reason,
        },
      });

      for (const item of order.items) {
        const inv = await tx.inventory.findUnique({
          where: { productId: item.productId },
          select: { id: true, quantity: true, reservedQty: true },
        });
        if (inv) {
          const nextReserved = Math.max(0, inv.reservedQty - item.quantity);
          await tx.inventory.update({
            where: { id: inv.id },
            data: { reservedQty: nextReserved },
          });
          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              type: "RELEASE",
              quantityDelta: item.quantity,
              balanceAfter: inv.quantity - nextReserved,
              referenceType: "ORDER",
              referenceId: order.id,
              notes: `Released on cancellation of ${order.orderNumber}`,
            },
          });
        }
      }

      return o;
    });

    return NextResponse.json({ order: updated });
  } catch (error) {
    console.error("Cancel order error:", error);
    return NextResponse.json(
      { error: "Unable to cancel order." },
      { status: 500 }
    );
  }
}
