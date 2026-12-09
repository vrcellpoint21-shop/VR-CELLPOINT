import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { verifyCustomerToken } from "@/shared/security/auth-security";
import { filterWholesalePriceForCustomer } from "@/features/catalog/services/catalog";

async function authenticateCustomer(request: Request) {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) return null;
  return verifyCustomerToken(token, "access");
}

const cartUpsertSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(0).max(1000),
});

export async function GET(request: Request) {
  const verified = await authenticateCustomer(request);
  if (!verified) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const customer = await prisma.customer.findUnique({
    where: { id: verified.sub },
    select: {
      customerType: true,
      cart: {
        include: {
          items: {
            include: {
              product: {
                include: {
                  brand: { select: { name: true } },
                  category: { select: { name: true } },
                  inventory: { select: { quantity: true, reservedQty: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  const customerType = customer?.customerType ?? "B2C";
  const items = (customer?.cart?.items ?? []).map((item) => {
    const wholesale = filterWholesalePriceForCustomer(
      Number(item.product.wholesalePrice),
      customerType
    );
    return {
      product: {
        id: item.product.id,
        name: item.product.name,
        sku: item.product.sku,
        brand: item.product.brand.name,
        category: item.product.category.name,
        compatibility: item.product.brand.name,
        retailPrice: Number(item.product.retailPrice),
        ...(typeof wholesale === "number" ? { wholesalePrice: wholesale } : {}),
        stockQty: item.product.inventory
          ? Math.max(
              0,
              item.product.inventory.quantity - item.product.inventory.reservedQty
            )
          : 0,
      },
      quantity: item.quantity,
    };
  });

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const verified = await authenticateCustomer(request);
  if (!verified) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const raw = await request.json();
  const parsed = cartUpsertSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid cart item." }, { status: 400 });
  }

  const cart = await prisma.cart.upsert({
    where: { customerId: verified.sub },
    update: {},
    create: { customerId: verified.sub },
  });

  if (parsed.data.quantity === 0) {
    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id, productId: parsed.data.productId },
    });
    return NextResponse.json({ ok: true });
  }

  const item = await prisma.cartItem.upsert({
    where: {
      cartId_productId: {
        cartId: cart.id,
        productId: parsed.data.productId,
      },
    },
    update: { quantity: parsed.data.quantity },
    create: {
      cartId: cart.id,
      productId: parsed.data.productId,
      quantity: parsed.data.quantity,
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
  const cart = await prisma.cart.findUnique({
    where: { customerId: verified.sub },
  });
  if (!cart) return NextResponse.json({ ok: true });

  await prisma.cartItem.deleteMany({
    where: {
      cartId: cart.id,
      ...(productId ? { productId } : {}),
    },
  });

  return NextResponse.json({ ok: true });
}
