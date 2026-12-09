import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { verifyCustomerToken } from "@/shared/security/auth-security";

const wishlistSchema = z.object({
  productId: z.string().min(1),
});

async function authenticateCustomer(request: Request) {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) return null;
  return verifyCustomerToken(token, "access");
}

export async function GET(request: Request) {
  const verified = await authenticateCustomer(request);
  if (!verified) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await prisma.wishlistItem.findMany({
    where: { customerId: verified.sub },
    include: {
      product: {
        include: {
          brand: { select: { name: true } },
          category: { select: { name: true } },
          inventory: { select: { quantity: true, reservedQty: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    items: rows.map((r) => ({
      id: r.product.id,
      name: r.product.name,
      sku: r.product.sku,
      brand: r.product.brand.name,
      category: r.product.category.name,
      compatibility: r.product.brand.name,
      retailPrice: Number(r.product.retailPrice),
      stockQty: r.product.inventory
        ? Math.max(0, r.product.inventory.quantity - r.product.inventory.reservedQty)
        : 0,
    })),
  });
}

export async function POST(request: Request) {
  const verified = await authenticateCustomer(request);
  if (!verified) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const raw = await request.json();
  const parsed = wishlistSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "productId is required" }, { status: 400 });
  }

  const item = await prisma.wishlistItem.upsert({
    where: {
      customerId_productId: {
        customerId: verified.sub,
        productId: parsed.data.productId,
      },
    },
    update: {},
    create: {
      customerId: verified.sub,
      productId: parsed.data.productId,
    },
  });

  return NextResponse.json({ item }, { status: 201 });
}

export async function DELETE(request: Request) {
  const verified = await authenticateCustomer(request);
  if (!verified) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId");
  if (!productId) {
    return NextResponse.json({ error: "productId is required" }, { status: 400 });
  }

  await prisma.wishlistItem.deleteMany({
    where: { customerId: verified.sub, productId },
  });

  return NextResponse.json({ ok: true });
}
