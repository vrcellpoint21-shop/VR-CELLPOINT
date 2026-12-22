import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import {
  productCreateSchema,
  slugify,
} from "@/features/catalog/services/catalog";
import { generateUniqueProductId } from "@/shared/utils/product-id";

export async function GET() {
  try {
    const guard = await requireAdminSession("products.read");
    if (!guard.ok) return guard.response;

    const products = await prisma.product.findMany({
      include: {
        category: { select: { id: true, name: true } },
        brand: { select: { id: true, name: true } },
        inventory: { select: { quantity: true, reservedQty: true, lowStockThreshold: true } },
        compatibility: {
          include: {
            mobileModel: {
              include: { mobileBrand: { select: { name: true } } },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 150,
    });

    return NextResponse.json({
      products: products.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        categoryId: p.categoryId,
        categoryName: p.category.name,
        brandId: p.brandId,
        brandName: p.brand.name,
        retailPrice: Number(p.retailPrice),
        wholesalePrice: Number(p.wholesalePrice),
        mrp: p.mrp ? Number(p.mrp) : null,
        taxRate: Number(p.taxRate),
        minOrderQtyB2B: p.minOrderQtyB2B,
        stockQty: p.inventory?.quantity ?? 0,
        reservedQty: p.inventory?.reservedQty ?? 0,
        lowStockThreshold: p.inventory?.lowStockThreshold ?? 5,
        isBestSeller: p.isBestSeller,
        isNewArrival: p.isNewArrival,
        isActive: p.isActive,
        compatibleModels: p.compatibility.map(
          (c) => `${c.mobileModel.mobileBrand.name} ${c.mobileModel.name}`
        ),
      })),
    });
  } catch (error) {
    console.error("Failed to fetch products:", error);
    return NextResponse.json(
      { error: "Unable to load products." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const guard = await requireAdminSession("products.write");
  if (!guard.ok) return guard.response;

  try {
    const raw = await request.json();
    const parsed = productCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid product data." },
        { status: 400 }
      );
    }

    const input = parsed.data;

    const [brandRec, categoryRec] = await Promise.all([
      prisma.brand.findUnique({
        where: { id: input.brandId },
        select: { name: true },
      }),
      prisma.category.findUnique({
        where: { id: input.categoryId },
        select: { name: true, parent: { select: { name: true } } },
      }),
    ]);

    const mainCatName = categoryRec?.parent?.name ?? categoryRec?.name;
    const subCatName = categoryRec?.parent ? categoryRec.name : undefined;

    const created = await prisma.$transaction(async (tx) => {
      const productId = await generateUniqueProductId(tx, {
        brandName: brandRec?.name,
        categoryName: mainCatName,
        subcategoryName: subCatName,
      });
      const baseSlug = slugify(`${input.name}-${productId}`);

      const product = await tx.product.create({
        data: {
          id: productId,
          name: input.name,
          slug: baseSlug,
          description: input.description ?? null,
          categoryId: input.categoryId,
          brandId: input.brandId,
          retailPrice: input.retailPrice,
          wholesalePrice: input.wholesalePrice,
          mrp: input.mrp ?? null,
          taxRate: input.taxRate,
          minOrderQtyB2B: input.minOrderQtyB2B,
          isBestSeller: input.isBestSeller,
          isNewArrival: input.isNewArrival,
          isFeatured: input.isFeatured,
          isActive: input.isActive,
          ...(input.specifications
            ? { specifications: input.specifications as object }
            : {}),
        },
      });

      await tx.inventory.create({
        data: {
          productId: product.id,
          quantity: input.initialStock,
          reservedQty: 0,
          lowStockThreshold: input.lowStockThreshold,
          warehouseLocation: input.warehouseLocation || "Main Warehouse",
        },
      });

      if (input.initialStock > 0) {
        await tx.stockMovement.create({
          data: {
            productId: product.id,
            type: "PURCHASE_IN",
            quantityDelta: input.initialStock,
            balanceAfter: input.initialStock,
            referenceType: "INITIAL_STOCK",
            notes: `Initial stock created with product (${
              input.warehouseLocation || "Main Warehouse"
            })`,
          },
        });
      }

      const resolvedImages = Array.from(
        new Set(
          [
            ...(input.imageUrls ?? []),
            ...(input.imageUrl ? [input.imageUrl] : []),
          ]
            .map((u) => u.trim())
            .filter(Boolean)
        )
      );

      if (resolvedImages.length > 0) {
        await tx.productImage.createMany({
          data: resolvedImages.map((url, idx) => ({
            productId: product.id,
            url,
            altText: input.name,
            sortOrder: idx,
            isPrimary: idx === 0,
          })),
        });
      }

      return product;
    });

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (error) {
    console.error("Failed to create product:", error);
    return NextResponse.json(
      { error: "Unable to create product." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const guard = await requireAdminSession("products.write");
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Product id is required." }, { status: 400 });
  }

  await prisma.product.update({
    where: { id },
    data: { isActive: false },
  });

  return NextResponse.json({ ok: true });
}
