import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import { generateSkuCode, productCreateSchema, slugify } from "@/features/catalog/services/catalog";

interface CsvImportRow {
  name: string;
  sku?: string;
  categoryId?: string;
  categoryName?: string;
  brandId?: string;
  brandName?: string;
  retailPrice: number;
  wholesalePrice: number;
  mrp?: number | null;
  taxRate?: number;
  minOrderQtyB2B?: number;
  initialStock?: number;
  lowStockThreshold?: number;
  description?: string | null;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  isFeatured?: boolean;
}

function parseOptionalBool(val: unknown, fallback: boolean): boolean {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const lower = val.trim().toLowerCase();
    if (["true", "yes", "1", "y"].includes(lower)) return true;
    if (["false", "no", "0", "n"].includes(lower)) return false;
  }
  return fallback;
}

export async function POST(request: Request) {
  const guard = await requireAdminSession("products.write");
  if (!guard.ok) return guard.response;

  try {
    const body = (await request.json()) as { rows?: CsvImportRow[] };
    if (!Array.isArray(body.rows) || body.rows.length === 0) {
      return NextResponse.json(
        { error: "At least one product row is required." },
        { status: 400 }
      );
    }

    const [existingCategories, existingBrands] = await Promise.all([
      prisma.category.findMany({ select: { id: true, name: true, slug: true } }),
      prisma.brand.findMany({ select: { id: true, name: true, slug: true } }),
    ]);

    const categoryByName = new Map(
      existingCategories.map((c) => [c.name.trim().toLowerCase(), c])
    );
    const brandByName = new Map(
      existingBrands.map((b) => [b.name.trim().toLowerCase(), b])
    );

    let createdCount = 0;
    let autoCreatedCategories = 0;
    let autoCreatedBrands = 0;
    const errors: string[] = [];

    for (let i = 0; i < body.rows.length; i++) {
      const row = body.rows[i];

      let resolvedCategoryId = row.categoryId?.trim() || "";
      let resolvedCategoryName = row.categoryName?.trim() || "";
      if (!resolvedCategoryId && resolvedCategoryName) {
        const key = resolvedCategoryName.toLowerCase();
        let cat = categoryByName.get(key);
        if (!cat) {
          const slug = slugify(resolvedCategoryName) || `cat-${Date.now()}`;
          cat = await prisma.category.upsert({
            where: { slug },
            update: {},
            create: { name: resolvedCategoryName, slug },
            select: { id: true, name: true, slug: true },
          });
          categoryByName.set(key, cat);
          autoCreatedCategories++;
        }
        resolvedCategoryId = cat.id;
        resolvedCategoryName = cat.name;
      }

      let resolvedBrandId = row.brandId?.trim() || "";
      let resolvedBrandName = row.brandName?.trim() || "";
      if (!resolvedBrandId && resolvedBrandName) {
        const key = resolvedBrandName.toLowerCase();
        let brand = brandByName.get(key);
        if (!brand) {
          const slug = slugify(resolvedBrandName) || `brand-${Date.now()}`;
          brand = await prisma.brand.upsert({
            where: { slug },
            update: {},
            create: { name: resolvedBrandName, slug },
            select: { id: true, name: true, slug: true },
          });
          brandByName.set(key, brand);
          autoCreatedBrands++;
        }
        resolvedBrandId = brand.id;
        resolvedBrandName = brand.name;
      }

      const skuValue =
        row.sku?.trim() ||
        generateSkuCode({
          brandName: resolvedBrandName,
          categoryName: resolvedCategoryName,
          productName: row.name,
        });

      const parsed = productCreateSchema.safeParse({
        name: row.name,
        sku: skuValue,
        description: row.description?.trim() || null,
        categoryId: resolvedCategoryId,
        brandId: resolvedBrandId,
        retailPrice: Number(row.retailPrice),
        wholesalePrice: Number(row.wholesalePrice),
        mrp: row.mrp !== undefined && row.mrp !== null && Number(row.mrp) > 0 ? Number(row.mrp) : null,
        taxRate: row.taxRate !== undefined && row.taxRate !== null && String(row.taxRate) !== "" ? Number(row.taxRate) : 18,
        minOrderQtyB2B:
          row.minOrderQtyB2B !== undefined && row.minOrderQtyB2B !== null && Number(row.minOrderQtyB2B) >= 1
            ? Number(row.minOrderQtyB2B)
            : 1,
        initialStock: Number(row.initialStock ?? 0),
        lowStockThreshold:
          row.lowStockThreshold !== undefined && row.lowStockThreshold !== null && String(row.lowStockThreshold) !== ""
            ? Number(row.lowStockThreshold)
            : 5,
        isNewArrival: parseOptionalBool(row.isNewArrival, true),
        isBestSeller: parseOptionalBool(row.isBestSeller, false),
        isFeatured: parseOptionalBool(row.isFeatured, false),
      });

      if (!parsed.success) {
        errors.push(`Row ${i + 1}: ${parsed.error.issues[0]?.message ?? "Invalid"}`);
        continue;
      }

      const existing = await prisma.product.findUnique({
        where: { sku: parsed.data.sku },
        select: { id: true },
      });
      if (existing) {
        errors.push(`Row ${i + 1}: SKU ${parsed.data.sku} already exists.`);
        continue;
      }

      await prisma.$transaction(async (tx) => {
        const product = await tx.product.create({
          data: {
            name: parsed.data.name,
            slug: slugify(`${parsed.data.name}-${parsed.data.sku}`),
            sku: parsed.data.sku,
            description: parsed.data.description ?? null,
            categoryId: parsed.data.categoryId,
            brandId: parsed.data.brandId,
            retailPrice: parsed.data.retailPrice,
            wholesalePrice: parsed.data.wholesalePrice,
            mrp: parsed.data.mrp ?? null,
            taxRate: parsed.data.taxRate,
            minOrderQtyB2B: parsed.data.minOrderQtyB2B,
            isNewArrival: parsed.data.isNewArrival,
            isBestSeller: parsed.data.isBestSeller,
            isFeatured: parsed.data.isFeatured,
          },
        });
        await tx.inventory.create({
          data: {
            productId: product.id,
            quantity: parsed.data.initialStock,
            reservedQty: 0,
            lowStockThreshold: parsed.data.lowStockThreshold,
          },
        });
        if (parsed.data.initialStock > 0) {
          await tx.stockMovement.create({
            data: {
              productId: product.id,
              type: "PURCHASE_IN",
              quantityDelta: parsed.data.initialStock,
              balanceAfter: parsed.data.initialStock,
              referenceType: "BULK_IMPORT",
              referenceId: product.id,
              notes: "Opening stock via Bulk Excel/CSV Import",
            },
          });
        }
      });
      createdCount++;
    }

    return NextResponse.json({
      createdCount,
      autoCreatedCategories,
      autoCreatedBrands,
      errors,
    });
  } catch (error) {
    console.error("Bulk CSV import error:", error);
    return NextResponse.json(
      { error: "Unable to process bulk import." },
      { status: 500 }
    );
  }
}
