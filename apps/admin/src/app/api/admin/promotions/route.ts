import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";

const couponSchema = z.object({
  code: z.string().trim().min(3, "Coupon code must be at least 3 chars").toUpperCase(),
  description: z.string().trim().optional(),
  discountType: z.enum(["PERCENTAGE", "FIXED"]),
  discountValue: z.number().positive("Discount value must be > 0"),
  minOrderAmount: z.number().min(0).optional().nullable(),
  maxDiscountAmount: z.number().positive().optional().nullable(),
  applicableTo: z.enum(["ALL", "B2C", "B2B"]).default("ALL"),
});

export async function GET() {
  try {
    const guard = await requireAdminSession("promotions.read");
    if (!guard.ok) return guard.response;

    const coupons = await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({
      coupons: coupons.map((c) => ({
        id: c.id,
        code: c.code,
        description: c.description,
        discountType: c.discountType,
        discountValue: Number(c.discountValue),
        minOrderAmount: c.minOrderAmount ? Number(c.minOrderAmount) : null,
        maxDiscountAmount: c.maxDiscountAmount ? Number(c.maxDiscountAmount) : null,
        applicableTo: c.applicableTo,
        usedCount: c.usedCount,
        isActive: c.isActive,
      })),
    });
  } catch (error) {
    console.error("Failed to fetch coupons:", error);
    return NextResponse.json(
      { error: "Unable to load coupons." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const guard = await requireAdminSession("promotions.write");
  if (!guard.ok) return guard.response;

  try {
    const raw = await request.json();
    const parsed = couponSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid coupon data." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (input.discountType === "PERCENTAGE" && input.discountValue > 90) {
      return NextResponse.json(
        { error: "Percentage discount cannot exceed 90%." },
        { status: 400 }
      );
    }

    const existing = await prisma.coupon.findUnique({
      where: { code: input.code },
    });
    if (existing) {
      return NextResponse.json(
        { error: `Coupon ${input.code} already exists.` },
        { status: 409 }
      );
    }

    const created = await prisma.coupon.create({
      data: {
        code: input.code,
        description: input.description ?? null,
        discountType: input.discountType,
        discountValue: input.discountValue,
        minOrderAmount: input.minOrderAmount ?? null,
        maxDiscountAmount: input.maxDiscountAmount ?? null,
        applicableTo: input.applicableTo,
      },
    });

    return NextResponse.json({ coupon: created }, { status: 201 });
  } catch (error) {
    console.error("Create coupon error:", error);
    return NextResponse.json(
      { error: "Unable to create coupon." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const guard = await requireAdminSession("promotions.write");
  if (!guard.ok) return guard.response;

  try {
    const raw = (await request.json()) as {
      id?: string;
      isActive?: boolean;
      applicableTo?: "ALL" | "B2C" | "B2B";
      discountValue?: number;
    };
    if (!raw.id) {
      return NextResponse.json({ error: "Coupon id is required." }, { status: 400 });
    }

    const updated = await prisma.coupon.update({
      where: { id: raw.id },
      data: {
        ...(typeof raw.isActive === "boolean" ? { isActive: raw.isActive } : {}),
        ...(raw.applicableTo ? { applicableTo: raw.applicableTo } : {}),
        ...(typeof raw.discountValue === "number" && raw.discountValue > 0
          ? { discountValue: raw.discountValue }
          : {}),
      },
    });
    return NextResponse.json({ coupon: updated });
  } catch (error) {
    console.error("Update coupon error:", error);
    return NextResponse.json(
      { error: "Unable to update coupon." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const guard = await requireAdminSession("promotions.write");
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Coupon id is required." }, { status: 400 });
  }

  await prisma.coupon.update({
    where: { id },
    data: { isActive: false },
  });

  return NextResponse.json({ ok: true });
}
