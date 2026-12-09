import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import {
  computeAvailableStock,
  stockAdjustmentSchema,
  validateStockAdjustment,
} from "@/features/catalog/services/inventory";

export async function GET() {
  try {
    const guard = await requireAdminSession("inventory.read");
    if (!guard.ok) return guard.response;

    const [items, movements] = await Promise.all([
      prisma.inventory.findMany({
        include: {
          product: {
            select: {
              id: true,
              sku: true,
              name: true,
              brand: { select: { name: true } },
              category: { select: { name: true } },
            },
          },
        },
        orderBy: { updatedAt: "desc" },
        take: 150,
      }),
      prisma.stockMovement.findMany({
        include: {
          product: { select: { sku: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);

    return NextResponse.json({
      items: items.map((inv) => ({
        id: inv.id,
        productId: inv.productId,
        sku: inv.product.sku,
        productName: inv.product.name,
        brandName: inv.product.brand.name,
        categoryName: inv.product.category.name,
        quantity: inv.quantity,
        reservedQty: inv.reservedQty,
        availableQty: computeAvailableStock(inv.quantity, inv.reservedQty),
        lowStockThreshold: inv.lowStockThreshold,
        warehouseLocation: inv.warehouseLocation,
        updatedAt: inv.updatedAt.toISOString(),
      })),
      movements: movements.map((m) => ({
        id: m.id,
        productId: m.productId,
        sku: m.product.sku,
        productName: m.product.name,
        type: m.type,
        quantityDelta: m.quantityDelta,
        balanceAfter: m.balanceAfter,
        notes: m.notes,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Failed to fetch inventory:", error);
    return NextResponse.json(
      { error: "Unable to load inventory." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireAdminSession("inventory.write");
    if (!guard.ok) return guard.response;

    const raw = await request.json();
    const parsed = stockAdjustmentSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid stock adjustment." },
        { status: 400 }
      );
    }

    const input = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.inventory.findUnique({
        where: { productId: input.productId },
      });
      if (!existing) {
        return { error: "Inventory record not found for product.", status: 404 as const };
      }

      const validation = validateStockAdjustment({
        currentQty: existing.quantity,
        reservedQty: existing.reservedQty,
        delta: input.quantityDelta,
      });

      if (!validation.valid || typeof validation.nextQty !== "number") {
        return { error: validation.error ?? "Invalid adjustment.", status: 400 as const };
      }

      const updated = await tx.inventory.update({
        where: { id: existing.id },
        data: {
          quantity: validation.nextQty,
          ...(typeof input.lowStockThreshold === "number"
            ? { lowStockThreshold: input.lowStockThreshold }
            : {}),
        },
      });

      await tx.stockMovement.create({
        data: {
          productId: input.productId,
          type: input.type,
          quantityDelta: input.quantityDelta,
          balanceAfter: validation.nextQty,
          referenceType: "ADMIN_ADJUSTMENT",
          notes: input.notes ?? null,
        },
      });

      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: guard.session.sub,
          action: "STOCK_ADJUSTED",
          entityType: "Inventory",
          entityId: updated.id,
          metadata: {
            productId: input.productId,
            delta: input.quantityDelta,
            balanceAfter: validation.nextQty,
          },
        },
      });

      return { updated, status: 200 as const };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({ inventory: result.updated });
  } catch (error) {
    console.error("Stock adjustment error:", error);
    return NextResponse.json(
      { error: "Unable to adjust stock." },
      { status: 500 }
    );
  }
}
