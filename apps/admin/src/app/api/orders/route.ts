import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { verifyCustomerToken } from "@/shared/security/auth-security";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const verified = await verifyCustomerToken(token, "access");
  if (!verified) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const orders = await prisma.order.findMany({
    where: { customerId: verified.sub },
    include: {
      items: {
        include: {
          product: {
            select: {
              images: {
                where: { isPrimary: true },
                take: 1,
                select: { url: true },
              },
            },
          },
        },
      },
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json({
    orders: orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      paymentStatus: o.paymentStatus,
      paymentMethod: o.payments[0]?.paymentMethod ?? "CASHFREE_UPI",
      itemCount: o.items.reduce((sum, i) => sum + i.quantity, 0),
      previewImageUrl: o.items[0]?.product?.images[0]?.url ?? undefined,
      previewTitle: o.items[0]?.productNameSnapshot ?? undefined,
      totals: {
        subtotal: Number(o.subtotal),
        discountAmount: Number(o.discountAmount),
        taxAmount: Number(o.taxAmount),
        shippingCharge: Number(o.shippingCharge),
        totalAmount: Number(o.totalAmount),
      },
      shippingAddress: o.shippingAddress,
      createdAt: o.createdAt.toISOString(),
      statusHistory: o.statusHistory.map((h) => ({
        status: h.status,
        note: h.notes ?? null,
        createdAt: h.createdAt.toISOString(),
      })),
    })),
  });
}
