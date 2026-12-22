import { NextResponse } from "next/server";
import type { CustomerType } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import { hashPassword } from "@/shared/security/auth-security";
import { generateUniqueCustomerId } from "@/shared/utils/customer-id";

export async function GET() {
  const guard = await requireAdminSession("customers.read");
  if (!guard.ok) return guard.response;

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

/** POST /api/admin/customers — create a new customer from the admin console */
export async function POST(request: Request) {
  const guard = await requireAdminSession("customers.write");
  if (!guard.ok) return guard.response;

  try {
    const body = (await request.json()) as {
      fullName?: string;
      email?: string;
      mobileNumber?: string;
      customerType?: "B2C" | "APPROVED_B2B" | "SUSPENDED";
      password?: string;
    };

    const mobile = body.mobileNumber?.trim() ?? "";
    if (
      !body.fullName?.trim() ||
      !body.email?.trim() ||
      !/^\d{10}$/.test(mobile) ||
      !body.password ||
      body.password.length < 6
    ) {
      return NextResponse.json(
        {
          error:
            "Full name, valid email, 10-digit mobile, and a password (6+ chars) are required.",
        },
        { status: 400 }
      );
    }

    const exists = await prisma.customer.findFirst({
      where: {
        OR: [
          { email: body.email.trim().toLowerCase() },
          { mobileNumber: mobile },
        ],
      },
      select: { id: true },
    });
    if (exists) {
      return NextResponse.json(
        { error: "A customer with this email or mobile already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(body.password);
    const customer = await prisma.$transaction(async (tx) => {
      const resolvedType = body.customerType ?? "B2C";
      const generatedId = await generateUniqueCustomerId(
        tx,
        resolvedType,
        body.fullName!.trim()
      );
      const c = await tx.customer.create({
        data: {
          id: generatedId,
          fullName: body.fullName!.trim(),
          email: body.email!.trim().toLowerCase(),
          mobileNumber: mobile,
          passwordHash,
          customerType: resolvedType,
        },
      });
      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: guard.session.sub,
          action: "CUSTOMER_CREATED",
          entityType: "Customer",
          entityId: c.id,
        },
      });
      return c;
    });

    return NextResponse.json({ customer: { id: customer.id } }, { status: 201 });
  } catch (error) {
    console.error("Customer create error:", error);
    return NextResponse.json(
      { error: "Unable to create the customer." },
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
        select: {
          id: true,
          fullName: true,
          email: true,
          mobileNumber: true,
          customerType: true,
          isActive: true,
          createdAt: true,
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
