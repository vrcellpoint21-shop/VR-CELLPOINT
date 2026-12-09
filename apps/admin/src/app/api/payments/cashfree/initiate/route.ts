import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { verifyCustomerToken } from "@/shared/security/auth-security";

const initiateSchema = z.object({
  orderId: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7)
      : null;

    if (!bearerToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const verified = await verifyCustomerToken(bearerToken, "access");
    if (!verified) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const raw = await request.json();
    const parsed = initiateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    const order = await prisma.order.findFirst({
      where: { id: parsed.data.orderId, customerId: verified.sub },
      include: {
        customer: { select: { email: true, mobileNumber: true, fullName: true } },
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (order.paymentStatus === "SUCCESS" || order.status === "CANCELLED") {
      return NextResponse.json(
        { error: "Payment cannot be initiated for a paid or cancelled order." },
        { status: 409 }
      );
    }

    const appId = process.env.CASHFREE_APP_ID;
    const secretKey = process.env.CASHFREE_SECRET_KEY;
    const cfEnv = process.env.CASHFREE_ENV === "production" ? "api" : "sandbox";
    const gatewayOrderId =
      order.payments[0]?.gatewayOrderId ?? `CF-${order.orderNumber}`;

    if (!appId || !secretKey) {
      return NextResponse.json({
        configured: false,
        gatewayOrderId,
        paymentSessionId: null,
        message:
          "Cashfree API keys are not configured yet; order remains in INITIATED state.",
      });
    }

    const cfResponse = await fetch(`https://${cfEnv}.cashfree.com/pg/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-version": "2023-08-01",
        "x-client-id": appId,
        "x-client-secret": secretKey,
      },
      body: JSON.stringify({
        order_id: gatewayOrderId,
        order_amount: Number(order.totalAmount),
        order_currency: "INR",
        customer_details: {
          customer_id: order.customerId,
          customer_name: order.customer.fullName,
          customer_email: order.customer.email,
          customer_phone: order.customer.mobileNumber,
        },
      }),
    });

    const cfJson = (await cfResponse.json()) as {
      payment_session_id?: string;
      message?: string;
    };

    if (!cfResponse.ok || !cfJson.payment_session_id) {
      return NextResponse.json(
        { error: cfJson.message ?? "Cashfree order creation failed." },
        { status: 502 }
      );
    }

    if (order.payments[0]) {
      await prisma.payment.update({
        where: { id: order.payments[0].id },
        data: { paymentSessionId: cfJson.payment_session_id },
      });
    }

    return NextResponse.json({
      configured: true,
      gatewayOrderId,
      paymentSessionId: cfJson.payment_session_id,
    });
  } catch (error) {
    console.error("Cashfree initiate error:", error);
    return NextResponse.json(
      { error: "Unable to initiate Cashfree payment." },
      { status: 500 }
    );
  }
}
