import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { verifyCashfreeWebhookSignature } from "@/features/orders/services/payments";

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
        order?: { order_id?: string; order_amount?: number };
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

      if (
        nextPaymentStatus === "SUCCESS" &&
        typeof payload.data?.order?.order_amount === "number" &&
        Math.abs(payload.data.order.order_amount - Number(payment.amount)) > 0.01
      ) {
        throw new Error(
          `Webhook amount mismatch for ${gatewayOrderId}: got ${payload.data.order.order_amount}, expected ${payment.amount}`
        );
      }

      const claimed = await tx.payment.updateMany({
        where: {
          id: payment.id,
          status: { not: "SUCCESS" },
        },
        data: {
          status: nextPaymentStatus,
          gatewayPaymentId: payload.data?.payment?.cf_payment_id ?? null,
          paymentMethod: payload.data?.payment?.payment_group ?? payment.paymentMethod,
          rawResponse: payload as object,
        },
      });
      if (claimed.count === 0) {
        return;
      }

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
      } else if (nextPaymentStatus === "FAILED" && payment.status !== "FAILED") {
        await tx.order.update({
          where: { id: payment.orderId },
          data: { paymentStatus: "FAILED" },
        });
        for (const item of payment.order.items) {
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
                balanceAfter: Math.max(0, inv.quantity - (inv.reservedQty - releaseQty)),
                referenceType: "ORDER",
                referenceId: payment.orderId,
                notes: `Released on failed payment for ${payment.order.orderNumber}`,
              },
            });
          }
        }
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
