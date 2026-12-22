import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import {
  PricingSummaryPayload,
  validatePricingUpdate,
} from "@/features/catalog/services/pricing";

export async function GET() {
  try {
    const guard = await requireAdminSession("pricing.read");
    if (!guard.ok) return guard.response;

    const products = await prisma.product.findMany({
      where: { isActive: true },
      orderBy: { updatedAt: "desc" },
      take: 100,
    });

    const payload: PricingSummaryPayload = {
      products: products.map((p) => ({
        id: p.id,
        name: p.name,
        retailPrice: Number(p.retailPrice),
        wholesalePrice: Number(p.wholesalePrice),
        mrp: p.mrp ? Number(p.mrp) : null,
        taxRate: Number(p.taxRate),
        minOrderQtyB2B: p.minOrderQtyB2B,
      })),
    };

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Failed to fetch pricing data:", error);
    return NextResponse.json(
      { error: "Unable to load pricing data." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const guard = await requireAdminSession("pricing.write");
  if (!guard.ok) return guard.response;

  try {
    const body = (await request.json()) as {
      productId?: string;
      retailPrice?: number;
      wholesalePrice?: number;
      minOrderQtyB2B?: number;
    };

    if (!body.productId) {
      return NextResponse.json(
        { error: "productId is required." },
        { status: 400 }
      );
    }

    const validation = validatePricingUpdate({
      retailPrice: Number(body.retailPrice),
      wholesalePrice: Number(body.wholesalePrice),
    });
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const updated = await prisma.product.update({
      where: { id: body.productId },
      data: {
        retailPrice: Number(body.retailPrice),
        wholesalePrice: Number(body.wholesalePrice),
        ...(typeof body.minOrderQtyB2B === "number" && body.minOrderQtyB2B >= 1
          ? { minOrderQtyB2B: body.minOrderQtyB2B }
          : {}),
      },
    });

    return NextResponse.json({
      id: updated.id,
      retailPrice: Number(updated.retailPrice),
      wholesalePrice: Number(updated.wholesalePrice),
      minOrderQtyB2B: updated.minOrderQtyB2B,
    });
  } catch (error) {
    console.error("Failed to update product pricing:", error);
    return NextResponse.json(
      { error: "Unable to update product pricing." },
      { status: 500 }
    );
  }
}
