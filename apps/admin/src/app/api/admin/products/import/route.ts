import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/admin-guard";
import { productCreateSchema, slugify } from "@/lib/catalog";

interface CsvImportRow {
  name: string;
  sku: string;
  categoryId: string;
  brandId: string;
  retailPrice: number;
  wholesalePrice: number;
  initialStock: number;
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

    let createdCount = 0;
    const errors: string[] = [];

    for (let i = 0; i < body.rows.length; i++) {
      const row = body.rows[i];
      const parsed = productCreateSchema.safeParse({
        ...row,
        retailPrice: Number(row.retailPrice),
        wholesalePrice: Number(row.wholesalePrice),
        initialStock: Number(row.initialStock ?? 0),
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
            categoryId: parsed.data.categoryId,
            brandId: parsed.data.brandId,
            retailPrice: parsed.data.retailPrice,
            wholesalePrice: parsed.data.wholesalePrice,
            taxRate: parsed.data.taxRate,
            minOrderQtyB2B: parsed.data.minOrderQtyB2B,
          },
        });
        await tx.inventory.create({
          data: {
            productId: product.id,
            quantity: parsed.data.initialStock,
            reservedQty: 0,
          },
        });
      });
      createdCount++;
    }

    return NextResponse.json({ createdCount, errors });
  } catch (error) {
    console.error("Bulk CSV import error:", error);
    return NextResponse.json(
      { error: "Unable to process bulk import." },
      { status: 500 }
    );
  }
}
