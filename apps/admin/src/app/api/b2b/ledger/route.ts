import { NextResponse } from "next/server";
import { verifyCustomerToken } from "@/shared/security/auth-security";
import { prisma } from "@/shared/db/prisma";

function formatDateLabel(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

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

  const [customer, b2bApp, orders, creditSetting] = await Promise.all([
    prisma.customer.findUnique({
      where: { id: verified.sub },
      select: { fullName: true, customerType: true },
    }),
    prisma.b2BApplication.findUnique({
      where: { customerId: verified.sub },
      select: { businessName: true, gstNumber: true, status: true },
    }),
    prisma.order.findMany({
      where: { customerId: verified.sub },
      orderBy: { createdAt: "desc" },
      take: 25,
      include: {
        items: { select: { id: true } },
        payments: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { paymentMethod: true, status: true, gatewayOrderId: true },
        },
      },
    }),
    prisma.appSetting.findUnique({
      where: { key: `b2b_credit_line_${verified.sub}` },
      select: { value: true },
    }),
  ]);

  const configuredLimit =
    typeof creditSetting?.value === "number"
      ? creditSetting.value
      : typeof (creditSetting?.value as { limit?: number } | null)?.limit === "number"
      ? (creditSetting?.value as { limit: number }).limit
      : customer?.customerType === "APPROVED_B2B"
      ? 500000
      : 0;

  let outstandingDue = 0;
  let gstInputCredit = 0;

  const entries = orders.map((order) => {
    const total = Number(order.totalAmount);
    const tax = Number(order.taxAmount);
    const isCancelled = order.status === "CANCELLED";
    const isPaid = order.paymentStatus === "SUCCESS";

    if (!isCancelled && !isPaid) {
      outstandingDue += total;
    }
    if (!isCancelled) {
      gstInputCredit += tax;
    }

    const latestPayment = order.payments[0];
    const tone: "due" | "cleared" | "paid" = isCancelled
      ? "cleared"
      : isPaid
      ? "paid"
      : "due";
    const statusLabel = isCancelled
      ? "Cancelled"
      : isPaid
      ? "Paid"
      : "Due";

    return {
      id: order.id,
      title: `Wholesale Invoice #${order.orderNumber}`,
      subtitle: `${formatDateLabel(order.createdAt)} â€¢ ${order.items.length} item${
        order.items.length === 1 ? "" : "s"
      }${latestPayment?.paymentMethod ? ` â€¢ ${latestPayment.paymentMethod}` : ""}`,
      amount: `${tone === "due" ? "+" : ""}â‚¹${total.toLocaleString("en-IN")}`,
      rawAmount: total,
      tone,
      statusLabel,
    };
  });

  const availableCredit = Math.max(0, configuredLimit - outstandingDue);

  return NextResponse.json({
    businessName: b2bApp?.businessName ?? customer?.fullName ?? "Business Account",
    gstNumber: b2bApp?.gstNumber ?? null,
    b2bStatus: b2bApp?.status ?? null,
    totalCreditLine: configuredLimit,
    outstandingDue,
    availableCredit,
    gstInputCredit: Math.round(gstInputCredit),
    entries,
  });
}

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const verified = await verifyCustomerToken(token, "access");
  if (!verified) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const dueOrders = await prisma.order.findMany({
    where: {
      customerId: verified.sub,
      status: { not: "CANCELLED" },
      paymentStatus: { in: ["PENDING", "INITIATED", "FAILED"] },
    },
    select: { id: true, totalAmount: true },
  });

  if (dueOrders.length === 0) {
    return NextResponse.json({ settledAmount: 0, settledCount: 0 });
  }

  const settledAmount = dueOrders.reduce(
    (sum, o) => sum + Number(o.totalAmount),
    0
  );

  await prisma.$transaction(async (tx) => {
    await tx.order.updateMany({
      where: { id: { in: dueOrders.map((o) => o.id) } },
      data: { paymentStatus: "SUCCESS" },
    });

    await tx.auditLog.create({
      data: {
        actorType: "CUSTOMER",
        actorId: verified.sub,
        action: "SETTLE_B2B_LEDGER",
        entityType: "B2B_LEDGER",
        entityId: verified.sub,
        metadata: {
          settledCount: dueOrders.length,
          settledAmount,
        },
      },
    });
  });

  return NextResponse.json({
    settledCount: dueOrders.length,
    settledAmount,
  });
}
