import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCashfreeWebhookSignature } from "@/lib/payments";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const timestamp = request.headers.get("x-webhook-timestamp") ?? "";
    const signature = request.headers.get("x-webhook-signature") ?? "";
    const secret = process.env.CASHFREE_WEBHOOK_SECRET ?? "";

    const signatureValid = secret
      ? verifyCashfreeWebhookSignature({
          rawBody,
          timestamp,
          signature,
          secret,
        })
      : process.env.NODE_ENV !== "production";

    const payload = JSON.parse(rawBody) as {
      type?: string;
      data?: {
        order?: { order_id?: string };
        payment?: {
          cf_payment_id?: string;
          payment_status?: string;
          payment_group?: string;
        };
      };
    };

    const gatewayOrderId = payload.data?.order?.order_id ?? null;
    const eventType = payload.type ?? "UNKNOWN";

    await prisma.paymentWebhookLog.create({
      data: {
        gateway: "CASHFREE",
        eventType,
        gatewayOrderId,
        signatureValid,
        payload: payload as object,
      },
    });

    if (!signatureValid) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    if (!gatewayOrderId) {
      return NextResponse.json({ ok: true });
    }

    const paymentStatusRaw = payload.data?.payment?.payment_status;
    const nextPaymentStatus =
      paymentStatusRaw === "SUCCESS"
        ? "SUCCESS"
        : paymentStatusRaw === "FAILED"
        ? "FAILED"
        : "PENDING";

    await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { gatewayOrderId },
        include: {
          order: {
            include: { items: true },
          },
        },
      });

      if (!payment || payment.status === "SUCCESS") {
        return;
      }

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: nextPaymentStatus,
          gatewayPaymentId: payload.data?.payment?.cf_payment_id ?? null,
          paymentMethod: payload.data?.payment?.payment_group ?? payment.paymentMethod,
          rawResponse: payload as object,
        },
      });

      if (nextPaymentStatus === "SUCCESS") {
        await tx.order.update({
          where: { id: payment.orderId },
          data: {
            paymentStatus: "SUCCESS",
            status: "CONFIRMED",
          },
        });

        await tx.orderStatusHistory.create({
          data: {
            orderId: payment.orderId,
            status: "CONFIRMED",
            notes: "Payment verified via Cashfree webhook.",
          },
        });

        for (const item of payment.order.items) {
          const inv = await tx.inventory.findUnique({
            where: { productId: item.productId },
          });
          if (inv) {
            const nextQty = Math.max(0, inv.quantity - item.quantity);
            const nextReserved = Math.max(0, inv.reservedQty - item.quantity);
            await tx.inventory.update({
              where: { id: inv.id },
              data: {
                quantity: nextQty,
                reservedQty: nextReserved,
              },
            });
            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                type: "SALE_OUT",
                quantityDelta: -item.quantity,
                balanceAfter: nextQty,
                referenceType: "ORDER",
                referenceId: payment.orderId,
                notes: `Sold via order ${payment.order.orderNumber}`,
              },
            });
          }
        }
      } else if (nextPaymentStatus === "FAILED") {
        await tx.order.update({
          where: { id: payment.orderId },
          data: { paymentStatus: "FAILED" },
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Cashfree webhook error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
