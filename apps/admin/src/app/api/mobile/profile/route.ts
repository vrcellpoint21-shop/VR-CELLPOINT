import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import {
  verifyCustomerToken,
  verifyPassword,
  hashPassword,
} from "@/shared/security/auth-security";

const addressSchema = z.object({
  label: z.string().trim().min(1).default("Shop"),
  recipientName: z.string().trim().min(2),
  phone: z.string().trim().regex(/^\d{10}$/),
  line1: z.string().trim().min(3),
  city: z.string().trim().min(2),
  state: z.string().trim().min(2),
  postalCode: z.string().trim().regex(/^\d{6}$/),
  isDefault: z.boolean().default(false),
});

const patchProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).optional(),
    email: z.union([z.literal(""), z.string().trim().email()]).optional(),
    currentPassword: z.string().optional(),
    newPassword: z.string().min(8).optional(),
  })
  .refine(
    (d) => {
      // If newPassword is provided, currentPassword must be too
      if (d.newPassword && !d.currentPassword) return false;
      return true;
    },
    {
      message: "Current password is required to set a new password.",
      path: ["currentPassword"],
    }
  );

function getBearerToken(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  return authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
}

export async function GET(request: Request) {
  const bearerToken = getBearerToken(request);
  if (!bearerToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const verified = await verifyCustomerToken(bearerToken, "access");
  if (!verified) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const customer = await prisma.customer.findUnique({
    where: { id: verified.sub },
    select: {
      id: true,
      fullName: true,
      email: true,
      mobileNumber: true,
      customerType: true,
      addresses: { orderBy: { isDefault: "desc" } },
      b2bApplication: { select: { businessName: true, status: true } },
    },
  });

  if (!customer) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  return NextResponse.json({ profile: customer });
}

export async function PATCH(request: Request) {
  const bearerToken = getBearerToken(request);
  if (!bearerToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const verified = await verifyCustomerToken(bearerToken, "access");
  if (!verified) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const raw = await request.json().catch(() => null);
  if (!raw) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = patchProfileSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid profile data." },
      { status: 400 }
    );
  }

  const { fullName, email, currentPassword, newPassword } = parsed.data;

  // Nothing to update
  if (fullName === undefined && email === undefined && !newPassword) {
    return NextResponse.json(
      { error: "No fields to update." },
      { status: 400 }
    );
  }

  // Load current record â€” only fetch passwordHash if we need to verify
  const customer = await prisma.customer.findUnique({
    where: { id: verified.sub },
    select: {
      id: true,
      fullName: true,
      email: true,
      mobileNumber: true,
      customerType: true,
      passwordHash: true,
    },
  });

  if (!customer) {
    return NextResponse.json({ error: "Customer not found." }, { status: 404 });
  }

  // Password change: verify current password first
  if (newPassword) {
    const passwordOk = await verifyPassword(currentPassword!, customer.passwordHash);
    if (!passwordOk) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 403 }
      );
    }
  }

  // Email uniqueness check
  if (email && email.toLowerCase() !== (customer.email ?? "").toLowerCase()) {
    const conflict = await prisma.customer.findUnique({
      where: { email: email.toLowerCase() },
      select: { id: true },
    });
    if (conflict) {
      return NextResponse.json(
        { error: "This email address is already in use." },
        { status: 409 }
      );
    }
  }

  const updateData: Record<string, unknown> = {};
  if (fullName) updateData.fullName = fullName;
  if (email !== undefined) updateData.email = email ? email.toLowerCase() : null;
  if (newPassword) updateData.passwordHash = await hashPassword(newPassword);

  const updated = await prisma.customer.update({
    where: { id: verified.sub },
    data: updateData,
    select: {
      id: true,
      fullName: true,
      email: true,
      mobileNumber: true,
      customerType: true,
    },
  });

  return NextResponse.json({ profile: updated });
}

export async function POST(request: Request) {
  const bearerToken = getBearerToken(request);
  if (!bearerToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const verified = await verifyCustomerToken(bearerToken, "access");
  if (!verified) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const raw = await request.json().catch(() => null);
  if (!raw) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = addressSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid address" },
      { status: 400 }
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    if (parsed.data.isDefault) {
      await tx.customerAddress.updateMany({
        where: { customerId: verified.sub },
        data: { isDefault: false },
      });
    }
    return tx.customerAddress.create({
      data: {
        customerId: verified.sub,
        ...parsed.data,
      },
    });
  });

  return NextResponse.json({ address: created }, { status: 201 });
}

const patchAddressSchema = z.object({
  addressId: z.string().trim().min(1),
  isDefault: z.boolean().optional(),
  label: z.string().trim().min(1).optional(),
  recipientName: z.string().trim().min(2).optional(),
  phone: z.string().trim().min(10).optional(),
  line1: z.string().trim().min(3).optional(),
  line2: z.string().trim().optional().nullable(),
  city: z.string().trim().min(2).optional(),
  state: z.string().trim().min(2).optional(),
  postalCode: z.string().trim().regex(/^\d{6}$/).optional(),
});

export async function PUT(request: Request) {
  const bearerToken = getBearerToken(request);
  if (!bearerToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const verified = await verifyCustomerToken(bearerToken, "access");
  if (!verified) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = patchAddressSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid address update" },
      { status: 400 }
    );
  }

  const existing = await prisma.customerAddress.findFirst({
    where: { id: parsed.data.addressId, customerId: verified.sub },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Address not found." }, { status: 404 });
  }

  const { addressId, ...fields } = parsed.data;
  const updated = await prisma.$transaction(async (tx) => {
    if (fields.isDefault) {
      await tx.customerAddress.updateMany({
        where: { customerId: verified.sub },
        data: { isDefault: false },
      });
    }
    return tx.customerAddress.update({
      where: { id: addressId },
      data: fields,
    });
  });

  return NextResponse.json({ address: updated });
}

export async function DELETE(request: Request) {
  const bearerToken = getBearerToken(request);
  if (!bearerToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const verified = await verifyCustomerToken(bearerToken, "access");
  if (!verified) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const addressId = searchParams.get("addressId")?.trim() ?? "";
  if (!addressId) {
    return NextResponse.json(
      { error: "addressId is required." },
      { status: 400 }
    );
  }

  const deleted = await prisma.customerAddress.deleteMany({
    where: { id: addressId, customerId: verified.sub },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ error: "Address not found." }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, addressId });
}
