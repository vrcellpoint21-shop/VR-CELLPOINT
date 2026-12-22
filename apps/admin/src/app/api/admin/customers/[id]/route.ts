import { NextResponse } from "next/server";
import type { CustomerType } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import { hashPassword } from "@/shared/security/auth-security";

/** GET /api/admin/customers/[id] — full customer profile */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminSession("customers.read");
  if (!guard.ok) return guard.response;

  const { id } = await params;
  try {
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        addresses: true,
        b2bApplication: {
          include: {
            documents: { orderBy: { uploadedAt: "desc" } },
          },
        },
        orders: {
          orderBy: { createdAt: "desc" },
          take: 50,
          select: {
            id: true,
            orderNumber: true,
            status: true,
            paymentStatus: true,
            totalAmount: true,
            createdAt: true,
            _count: { select: { items: true } },
          },
        },
        customPrices: {
          include: { product: { select: { id: true, name: true } } },
        },
        _count: { select: { orders: true, wishlistItems: true } },
      },
    });

    if (!customer) {
      return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    }

    const activities = await prisma.auditLog.findMany({
      where: { entityType: "Customer", entityId: id },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        action: true,
        actorType: true,
        metadata: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      customer: {
        id: customer.id,
        fullName: customer.fullName,
        email: customer.email,
        mobileNumber: customer.mobileNumber,
        customerType: customer.customerType,
        isEmailVerified: customer.isEmailVerified,
        isMobileVerified: customer.isMobileVerified,
        isActive: customer.isActive,
        createdAt: customer.createdAt.toISOString(),
        orderCount: customer._count.orders,
        wishlistCount: customer._count.wishlistItems,
        b2bApplication: customer.b2bApplication
          ? {
              id: customer.b2bApplication.id,
              status: customer.b2bApplication.status,
              businessName: customer.b2bApplication.businessName,
              ownerName: customer.b2bApplication.ownerName,
              contactNumber: customer.b2bApplication.contactNumber,
              email: customer.b2bApplication.email,
              businessType: customer.b2bApplication.businessType,
              gstNumber: customer.b2bApplication.gstNumber,
              panNumber: customer.b2bApplication.panNumber,
              businessAddress: customer.b2bApplication.businessAddress,
              reviewNotes: customer.b2bApplication.reviewNotes,
              reviewedAt: customer.b2bApplication.reviewedAt?.toISOString() ?? null,
              documents: customer.b2bApplication.documents.map((doc) => ({
                id: doc.id,
                documentType: doc.documentType,
                fileUrl: doc.fileUrl,
                fileName: doc.fileName,
                uploadedAt: doc.uploadedAt.toISOString(),
              })),
            }
          : null,
        addresses: customer.addresses.map((a) => ({
          ...a,
          createdAt: a.createdAt.toISOString(),
        })),
        orders: customer.orders.map((o) => ({
          ...o,
          itemCount: o._count.items,
          totalAmount: Number(o.totalAmount),
          createdAt: o.createdAt.toISOString(),
        })),
        customPrices: customer.customPrices.map((cp) => ({
          id: cp.id,
          productId: cp.product.id,
          productName: cp.product.name,
          price: Number(cp.customPrice),
        })),
      },
      activities: activities.map((a) => ({
        ...a,
        createdAt: a.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Customer detail error:", error);
    return NextResponse.json(
      { error: "Unable to load the customer." },
      { status: 500 }
    );
  }
}

/** PUT /api/admin/customers/[id] — edit customer profile */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminSession("customers.write");
  if (!guard.ok) return guard.response;

  const { id } = await params;
  try {
    const body = (await request.json()) as {
      fullName?: string;
      email?: string;
      mobileNumber?: string;
      customerType?: CustomerType;
      isActive?: boolean;
      newPassword?: string;
    };

    const data: Record<string, unknown> = {};
    if (body.fullName?.trim()) data.fullName = body.fullName.trim();
    if (body.email?.trim()) data.email = body.email.trim().toLowerCase();
    if (body.mobileNumber?.trim())
      data.mobileNumber = body.mobileNumber.trim();
    if (body.customerType) data.customerType = body.customerType;
    if (typeof body.isActive === "boolean") data.isActive = body.isActive;
    if (body.newPassword && body.newPassword.length >= 6) {
      data.passwordHash = await hashPassword(body.newPassword);
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "Nothing to update." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const c = await tx.customer.update({ where: { id }, data });
      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: guard.session.sub,
          action: "CUSTOMER_UPDATED",
          entityType: "Customer",
          entityId: id,
          metadata: { fields: Object.keys(data) },
        },
      });
      return c;
    });

    return NextResponse.json({ customer: { id: updated.id } });
  } catch (error) {
    console.error("Customer update error:", error);
    return NextResponse.json(
      { error: "Unable to update the customer (check for duplicate email/mobile)." },
      { status: 500 }
    );
  }
}
