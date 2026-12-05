import { NextResponse } from "next/server";
import type { CustomerType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/admin-guard";

export async function GET() {
  try {
    const customers = await prisma.customer.findMany({
      include: {
        b2bApplication: { select: { businessName: true, status: true } },
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 150,
    });

    return NextResponse.json({
      customers: customers.map((c) => ({
        id: c.id,
        fullName: c.fullName,
        email: c.email,
        mobileNumber: c.mobileNumber,
        customerType: c.customerType,
        businessName: c.b2bApplication?.businessName ?? null,
        isActive: c.isActive,
        orderCount: c._count.orders,
        createdAt: c.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Failed to fetch customers:", error);
    return NextResponse.json(
      { error: "Unable to load customers." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const guard = await requireAdminSession("customers.write");
    if (!guard.ok) return guard.response;

    const body = (await request.json()) as {
      customerId?: string;
      action?: "SUSPEND" | "ACTIVATE";
    };

    if (!body.customerId || !body.action) {
      return NextResponse.json(
        { error: "customerId and action are required." },
        { status: 400 }
      );
    }

    const existing = await prisma.customer.findUnique({
      where: { id: body.customerId },
      include: { b2bApplication: { select: { status: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    }

    const nextType: CustomerType =
      body.action === "SUSPEND"
        ? "SUSPENDED"
        : existing.b2bApplication?.status === "APPROVED"
        ? "APPROVED_B2B"
        : "B2C";

    const updated = await prisma.$transaction(async (tx) => {
      const c = await tx.customer.update({
        where: { id: existing.id },
        data: {
          isActive: body.action === "ACTIVATE",
          customerType: nextType,
        },
      });
      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: guard.session.sub,
          action: `CUSTOMER_${body.action}`,
          entityType: "Customer",
          entityId: c.id,
          metadata: { nextType },
        },
      });
      return c;
    });

    return NextResponse.json({ customer: updated });
  } catch (error) {
    console.error("Customer update error:", error);
    return NextResponse.json(
      { error: "Unable to update customer." },
      { status: 500 }
    );
  }
}
