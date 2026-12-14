import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { verifyCustomerToken } from "@/shared/security/auth-security";
import { canTransitionOrderStatus } from "@/features/orders/services/orders";

const returnSchema = z.object({
  reason: z.string().trim().min(3),
  notes: z.string().trim().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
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
  const raw = await request.json();
  const parsed = returnSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Return reason is required." }, { status: 400 });
  }

  const order = await prisma.order.findFirst({
    where: {
      OR: [{ id }, { orderNumber: id }],
      customerId: verified.sub,
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (!canTransitionOrderStatus(order.status, "RETURNED")) {
    return NextResponse.json(
      { error: `Order in status ${order.status} cannot be returned.` },
      { status: 400 }
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const o = await tx.order.update({
      where: { id: order.id },
      data: { status: "RETURNED" },
    });
    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        status: "RETURNED",
        notes: `${parsed.data.reason}${
          parsed.data.notes ? ` — ${parsed.data.notes}` : ""
        }`,
      },
    });
    const returnNumber = `RET-${order.orderNumber.replace(/^ORD-?/i, "")}`;
    const returnRequest = await tx.returnRequest.upsert({
      where: { returnNumber },
      update: {
        reason: parsed.data.reason,
        adminNotes: parsed.data.notes ?? null,
        refundAmount: order.totalAmount,
      },
      create: {
        returnNumber,
        orderId: order.id,
        customerId: verified.sub,
        reason: parsed.data.reason,
        adminNotes: parsed.data.notes ?? null,
        status: "REQUESTED",
        refundAmount: order.totalAmount,
      },
    });
    return { order: o, returnRequest };
  });

  return NextResponse.json({
    order: updated.order,
    returnRequest: {
      returnNumber: updated.returnRequest.returnNumber,
      status: updated.returnRequest.status,
      reason: updated.returnRequest.reason,
      refundAmount: Number(updated.returnRequest.refundAmount ?? order.totalAmount),
      createdAt: updated.returnRequest.createdAt.toISOString(),
    },
  });
}
