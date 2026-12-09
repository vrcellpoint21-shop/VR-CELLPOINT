import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminSession("orders.read");
  if (!guard.ok) return guard.response;

  try {
    const { id } = await context.params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        customer: { select: { fullName: true, email: true, mobileNumber: true } },
        items: true,
        statusHistory: { orderBy: { createdAt: "desc" } },
        payments: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    return NextResponse.json({
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        customerTypeSnapshot: order.customerTypeSnapshot,
        customer: order.customer,
        shippingAddress: order.shippingAddress,
        subtotal: Number(order.subtotal),
        discountAmount: Number(order.discountAmount),
        taxAmount: Number(order.taxAmount),
        shippingCharge: Number(order.shippingCharge),
        totalAmount: Number(order.totalAmount),
        createdAt: order.createdAt.toISOString(),
        items: order.items.map((i) => ({
          id: i.id,
          productNameSnapshot: i.productNameSnapshot,
          skuSnapshot: i.skuSnapshot,
          quantity: i.quantity,
          unitPrice: Number(i.unitPrice),
          totalPrice: Number(i.totalPrice),
        })),
        statusHistory: order.statusHistory.map((h) => ({
          id: h.id,
          status: h.status,
          notes: h.notes,
          createdAt: h.createdAt.toISOString(),
        })),
        payments: order.payments.map((p) => ({
          id: p.id,
          gateway: p.gateway,
          gatewayOrderId: p.gatewayOrderId,
          status: p.status,
          amount: Number(p.amount),
        })),
      },
    });
  } catch (error) {
    console.error("Failed to fetch order details:", error);
    return NextResponse.json(
      { error: "Unable to load order details." },
      { status: 500 }
    );
  }
}
