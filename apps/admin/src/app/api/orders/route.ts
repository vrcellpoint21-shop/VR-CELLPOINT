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
      payments: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          refunds: { orderBy: { createdAt: "desc" }, take: 1 },
        },
      },
      returns: { orderBy: { createdAt: "desc" }, take: 1 },
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json({
    orders: orders.map((o) => {
      const latestReturn = o.returns[0];
      const latestPayment = o.payments[0];
      const latestRefund = latestPayment?.refunds[0];
      return {
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        paymentStatus: o.paymentStatus,
        paymentMethod: latestPayment?.paymentMethod ?? "CASHFREE_UPI",
        itemCount: o.items.reduce((sum, i) => sum + i.quantity, 0),
        previewImageUrl: o.items[0]?.product?.images[0]?.url ?? undefined,
        previewTitle: o.items[0]?.productNameSnapshot ?? undefined,
        previewProductId: o.items[0]?.productId ?? undefined,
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
        returnSummary: latestReturn
          ? {
              returnNumber: latestReturn.returnNumber,
              status: latestReturn.status,
              reason: latestReturn.reason,
              refundAmount: Number(latestReturn.refundAmount ?? o.totalAmount),
              createdAt: latestReturn.createdAt.toISOString(),
            }
          : undefined,
        refundSummary: latestRefund
          ? {
              refundId: latestRefund.gatewayRefundId ?? latestRefund.id,
              amount: Number(latestRefund.amount),
              status: latestRefund.status,
              reason: latestRefund.reason ?? "Order cancellation / return",
              createdAt: latestRefund.createdAt.toISOString(),
            }
          : undefined,
      };
    }),
  });
}
