import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import { slugify } from "@/features/catalog/services/catalog";

/** GET /api/admin/products/[id] — full product detail */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminSession("products.read");
  if (!guard.ok) return guard.response;

  const { id } = await params;
  try {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true } },
        brand: { select: { id: true, name: true } },
        inventory: true,
        images: { orderBy: { sortOrder: "asc" } },
        compatibility: {
          include: {
            mobileModel: {
              include: { mobileBrand: { select: { id: true, name: true } } },
            },
          },
        },
        customPrices: {
          include: {
            customer: { select: { id: true, fullName: true, email: true } },
          },
        },
        _count: { select: { orderItems: true, wishlistItems: true } },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    // Order performance stats
    const orderStats = await prisma.orderItem.aggregate({
      where: { productId: id },
      _sum: { quantity: true, totalPrice: true },
    });

    // Stock movement history
    const movements = await prisma.stockMovement.findMany({
      where: { productId: id },
      orderBy: { createdAt: "desc" },
      take: 25,
    });

    return NextResponse.json({
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        specifications: product.specifications,
        categoryId: product.categoryId,
        categoryName: product.category.name,
        brandId: product.brandId,
        brandName: product.brand.name,
        retailPrice: Number(product.retailPrice),
        wholesalePrice: Number(product.wholesalePrice),
        mrp: product.mrp ? Number(product.mrp) : null,
        taxRate: Number(product.taxRate),
        minOrderQtyB2B: product.minOrderQtyB2B,
        isBestSeller: product.isBestSeller,
        isNewArrival: product.isNewArrival,
        isFeatured: product.isFeatured,
        isActive: product.isActive,
        createdAt: product.createdAt.toISOString(),
        inventory: product.inventory
          ? {
              quantity: product.inventory.quantity,
              reservedQty: product.inventory.reservedQty,
              lowStockThreshold: product.inventory.lowStockThreshold,
              warehouseLocation: product.inventory.warehouseLocation,
            }
          : null,
        images: product.images.map((img) => ({
          id: img.id,
          url: img.url,
          altText: img.altText,
          isPrimary: img.isPrimary,
          sortOrder: img.sortOrder,
        })),
        compatibility: product.compatibility.map((c) => ({
          modelId: c.mobileModelId,
          brand: c.mobileModel.mobileBrand.name,
          model: c.mobileModel.name,
        })),
        customPrices: product.customPrices.map((cp) => ({
          id: cp.id,
          customerId: cp.customer.id,
          customerName: cp.customer.fullName,
          customerEmail: cp.customer.email,
          price: Number(cp.customPrice),
        })),
        stats: {
          unitsSold: orderStats._sum.quantity ?? 0,
          revenue: Number(orderStats._sum.totalPrice ?? 0),
          wishlistCount: product._count.wishlistItems,
        },
        movements: movements.map((m) => ({
          id: m.id,
          type: m.type,
          quantityDelta: m.quantityDelta,
          balanceAfter: m.balanceAfter,
          notes: m.notes,
          createdAt: m.createdAt.toISOString(),
        })),
      },
    });
  } catch (error) {
    console.error("Product detail error:", error);
    return NextResponse.json(
      { error: "Unable to load the product." },
      { status: 500 }
    );
  }
}

/** PUT /api/admin/products/[id] — update product (edit screen) */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminSession("products.write");
  if (!guard.ok) return guard.response;

  const { id } = await params;
  try {
    const body = (await request.json()) as {
      name?: string;
      description?: string | null;
      categoryId?: string;
      brandId?: string;
      retailPrice?: number;
      wholesalePrice?: number;
      mrp?: number | null;
      taxRate?: number;
      minOrderQtyB2B?: number;
      isBestSeller?: boolean;
      isNewArrival?: boolean;
      isFeatured?: boolean;
      isActive?: boolean;
      specifications?: Record<string, string> | null;
      compatibleModelIds?: string[];
    };

    const existing = await prisma.product.findUnique({
      where: { id },
      select: { id: true, name: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const data: Record<string, unknown> = {};
      if (body.name?.trim()) {
        data.name = body.name.trim();
        data.slug = slugify(`${body.name.trim()}-${existing.id}`);
      }
      // Product ID remains unchanged after creation
      if (body.description !== undefined)
        data.description = body.description || null;
      if (body.categoryId) data.categoryId = body.categoryId;
      if (body.brandId) data.brandId = body.brandId;
      if (typeof body.retailPrice === "number")
        data.retailPrice = body.retailPrice;
      if (typeof body.wholesalePrice === "number")
        data.wholesalePrice = body.wholesalePrice;
      if (body.mrp !== undefined) data.mrp = body.mrp ?? null;
      if (typeof body.taxRate === "number") data.taxRate = body.taxRate;
      if (typeof body.minOrderQtyB2B === "number")
        data.minOrderQtyB2B = body.minOrderQtyB2B;
      if (typeof body.isBestSeller === "boolean")
        data.isBestSeller = body.isBestSeller;
      if (typeof body.isNewArrival === "boolean")
        data.isNewArrival = body.isNewArrival;
      if (typeof body.isFeatured === "boolean") data.isFeatured = body.isFeatured;
      if (typeof body.isActive === "boolean") data.isActive = body.isActive;
      if (body.specifications !== undefined)
        data.specifications = body.specifications ?? undefined;

      const p = await tx.product.update({ where: { id }, data });

      // Replace product images when provided
      if (Array.isArray((body as { imageUrls?: unknown }).imageUrls)) {
        const rawUrls = (body as { imageUrls: unknown[] }).imageUrls
          .filter((u): u is string => typeof u === "string")
          .map((u) => u.trim())
          .filter(Boolean);
        const uniqueUrls = Array.from(new Set(rawUrls));
        await tx.productImage.deleteMany({ where: { productId: id } });
        if (uniqueUrls.length > 0) {
          await tx.productImage.createMany({
            data: uniqueUrls.map((url, idx) => ({
              productId: id,
              url,
              altText: body.name?.trim() || existing.name,
              sortOrder: idx,
              isPrimary: idx === 0,
            })),
          });
        }
      }

      // Replace B2B quantity tiers when provided
      // Replace compatibility set when provided
      if (Array.isArray(body.compatibleModelIds)) {
        await tx.productCompatibility.deleteMany({ where: { productId: id } });
        if (body.compatibleModelIds.length > 0) {
          await tx.productCompatibility.createMany({
            data: body.compatibleModelIds.map((mobileModelId) => ({
              productId: id,
              mobileModelId,
            })),
          });
        }
      }

      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: guard.session.sub,
          action: body.isActive === false ? "PRODUCT_ARCHIVED" : "PRODUCT_UPDATED",
          entityType: "Product",
          entityId: id,
          metadata: { fields: Object.keys(data) },
        },
      });

      return p;
    });

    return NextResponse.json({ product: { id: updated.id } });
  } catch (error) {
    console.error("Product update error:", error);
    return NextResponse.json(
      { error: "Unable to update the product." },
      { status: 500 }
    );
  }
}

/** DELETE /api/admin/products/[id] — delete unused product or archive if ordered */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminSession("products.write");
  if (!guard.ok) return guard.response;

  const { id } = await params;
  try {
    const orderItemCount = await prisma.orderItem.count({
      where: { productId: id },
    });

    if (orderItemCount === 0) {
      await prisma.$transaction([
        prisma.product.delete({ where: { id } }),
        prisma.auditLog.create({
          data: {
            actorType: "ADMIN",
            actorId: guard.session.sub,
            action: "PRODUCT_DELETED",
            entityType: "Product",
            entityId: id,
          },
        }),
      ]);
      return NextResponse.json({ ok: true, deleted: true });
    }

    await prisma.$transaction([
      prisma.product.update({ where: { id }, data: { isActive: false } }),
      prisma.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: guard.session.sub,
          action: "PRODUCT_ARCHIVED",
          entityType: "Product",
          entityId: id,
        },
      }),
    ]);
    return NextResponse.json({ ok: true, archived: true });
  } catch (error) {
    console.error("Product delete error:", error);
    return NextResponse.json(
      { error: "Unable to delete the product." },
      { status: 500 }
    );
  }
}

/** PATCH /api/admin/products/[id] — toggle product active/inactive status */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminSession("products.write");
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const raw = (await request.json()) as { isActive?: unknown };
    if (typeof raw.isActive !== "boolean") {
      return NextResponse.json(
        { error: "isActive boolean is required." },
        { status: 400 }
      );
    }

    const updated = await prisma.product.update({
      where: { id },
      data: { isActive: raw.isActive },
      select: { id: true, isActive: true },
    });

    return NextResponse.json({ product: updated });
  } catch (error) {
    console.error("Product status toggle error:", error);
    return NextResponse.json(
      { error: "Unable to update product status." },
      { status: 500 }
    );
  }
}
