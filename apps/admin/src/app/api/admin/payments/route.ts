import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";

export async function GET() {
  try {
    const guard = await requireAdminSession("payments.read");
    if (!guard.ok) return guard.response;
    const [payments, webhooks] = await Promise.all([
      prisma.payment.findMany({
        include: {
          order: {
            select: {
              orderNumber: true,
              customer: { select: { fullName: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.paymentWebhookLog.findMany({
        orderBy: { processedAt: "desc" },
        take: 25,
      }),
    ]);

    return NextResponse.json({
      payments: payments.map((p) => ({
        id: p.id,
        orderNumber: p.order.orderNumber,
        customerName: p.order.customer.fullName,
        gateway: p.gateway,
        gatewayOrderId: p.gatewayOrderId,
        gatewayPaymentId: p.gatewayPaymentId,
        amount: Number(p.amount),
        status: p.status,
        paymentMethod: p.paymentMethod,
        createdAt: p.createdAt.toISOString(),
      })),
      webhooks: webhooks.map((w) => ({
        id: w.id,
        eventType: w.eventType,
        gatewayOrderId: w.gatewayOrderId,
        signatureValid: w.signatureValid,
        processedAt: w.processedAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Failed to fetch payments:", error);
    return NextResponse.json(
      { error: "Unable to load payments." },
      { status: 500 }
    );
  }
}
