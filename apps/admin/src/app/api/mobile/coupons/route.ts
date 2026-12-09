import { NextResponse } from "next/server";
import type { CustomerType } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { verifyCustomerToken } from "@/shared/security/auth-security";

export async function GET(request: Request) {
  try {
    let customerType: CustomerType | null = null;
    const authHeader = request.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7)
      : null;

    if (bearerToken) {
      const verified = await verifyCustomerToken(bearerToken, "access");
      if (verified) {
        const customer = await prisma.customer.findUnique({
          where: { id: verified.sub },
          select: { customerType: true },
        });
        customerType = customer?.customerType ?? null;
      }
    }

    const { searchParams } = new URL(request.url);
    const codeParam = searchParams.get("code")?.trim().toUpperCase() ?? "";
    const subtotalParam = Number(searchParams.get("subtotal") ?? "0");
    const subtotal = Number.isFinite(subtotalParam) ? Math.max(0, subtotalParam) : 0;

    const now = new Date();
    const coupons = await prisma.coupon.findMany({
      where: {
        isActive: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ expiresAt: null }, { expiresAt: { gte: now } }] },
        ],
      },
      orderBy: { createdAt: "desc" },
    });

    const visibleCoupons = coupons.filter((c) => {
      if (c.usageLimit !== null && c.usedCount >= c.usageLimit) return false;
      if (!c.applicableTo || c.applicableTo === "ALL") return true;
      if (c.applicableTo === "B2B") return customerType === "APPROVED_B2B";
      if (c.applicableTo === "B2C") return customerType !== "APPROVED_B2B";
      return true;
    });

    if (codeParam) {
      const matched = visibleCoupons.find(
        (c) => c.code.toUpperCase() === codeParam
      );
      if (!matched) {
        return NextResponse.json({
          valid: false,
          discountAmount: 0,
          error: "Invalid or expired coupon code.",
        });
      }
      const minOrder = matched.minOrderAmount ? Number(matched.minOrderAmount) : 0;
      if (subtotal < minOrder) {
        return NextResponse.json({
          valid: false,
          discountAmount: 0,
          error: `Minimum order of â‚¹${minOrder.toLocaleString("en-IN")} required.`,
        });
      }
      const rawDiscount =
        matched.discountType === "PERCENTAGE"
          ? (subtotal * Number(matched.discountValue)) / 100
          : Number(matched.discountValue);
      const maxCap = matched.maxDiscountAmount
        ? Number(matched.maxDiscountAmount)
        : rawDiscount;
      const discountAmount = Math.round(Math.min(rawDiscount, maxCap, subtotal));

      return NextResponse.json({
        valid: true,
        discountAmount,
        coupon: {
          id: matched.id,
          code: matched.code,
          description: matched.description ?? "",
          discountType:
            matched.discountType === "PERCENTAGE" ? "percentage" : "fixed",
          discountValue: Number(matched.discountValue),
          minOrderValue: minOrder || undefined,
          maxDiscount: matched.maxDiscountAmount
            ? Number(matched.maxDiscountAmount)
            : undefined,
          expiresAt: matched.expiresAt
            ? matched.expiresAt.toISOString().slice(0, 10)
            : "",
        },
      });
    }

    return NextResponse.json({
      coupons: visibleCoupons.map((c) => ({
        id: c.id,
        code: c.code,
        title: c.code,
        description:
          c.description ||
          (c.discountType === "PERCENTAGE"
            ? `Get ${Number(c.discountValue)}% off`
            : `Get â‚¹${Number(c.discountValue)} off`),
        discountType: c.discountType === "PERCENTAGE" ? "percentage" : "fixed",
        discountValue: Number(c.discountValue),
        minOrderValue: c.minOrderAmount ? Number(c.minOrderAmount) : undefined,
        maxDiscount: c.maxDiscountAmount
          ? Number(c.maxDiscountAmount)
          : undefined,
        expiresAt: c.expiresAt ? c.expiresAt.toISOString().slice(0, 10) : "No expiry",
      })),
    });
  } catch (error) {
    console.error("Mobile coupons API error:", error);
    return NextResponse.json(
      { error: "Unable to load coupons." },
      { status: 500 }
    );
  }
}
