import "dotenv/config";
import { Pool } from "pg";
import { formatProductId } from "../../src/shared/utils/product-id";

const PRODUCT_ID_REGEX = /^VR-[A-Z0-9]+-[A-Z0-9]+(?:-[A-Z0-9]+)?-\d{5,}$/;

const CHILD_TABLES_WITH_PRODUCT_ID = [
  "ProductImage",
  "ProductCompatibility",
  "CustomerSpecificPrice",
  "Inventory",
  "StockMovement",
  "CartItem",
  "WishlistItem",
  "OrderItem",
  "ProductVariant",
  "ProductPrice",
  "QuantityPriceBreak",
  "PriceChangeLog",
  "StockReservation",
  "ProductReview",
];

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required.");
  }

  const pool = new Pool({ connectionString });
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const skuColCheck = await client.query<{ exists: boolean }>(
      `SELECT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'Product' AND column_name = 'sku'
      ) AS exists`
    );
    const hasSkuColumn = Boolean(skuColCheck.rows[0]?.exists);

    const productsRes = await client.query<{
      id: string;
      name: string;
      slug: string;
      description: string | null;
      specifications: unknown;
      categoryId: string;
      brandId: string;
      retailPrice: string;
      wholesalePrice: string;
      mrp: string | null;
      taxRate: string;
      minOrderQtyB2B: number;
      isBestSeller: boolean;
      isNewArrival: boolean;
      isFeatured: boolean;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
      brandName: string | null;
      categoryName: string | null;
      parentCategoryName: string | null;
    }>(
      `SELECT
        p.id, p.name, p.slug, p.description, p.specifications,
        p."categoryId", p."brandId", p."retailPrice", p."wholesalePrice",
        p.mrp, p."taxRate", p."minOrderQtyB2B", p."isBestSeller",
        p."isNewArrival", p."isFeatured", p."isActive", p."createdAt", p."updatedAt",
        b.name AS "brandName",
        c.name AS "categoryName",
        pc.name AS "parentCategoryName"
      FROM "Product" p
      LEFT JOIN "Brand" b ON b.id = p."brandId"
      LEFT JOIN "Category" c ON c.id = p."categoryId"
      LEFT JOIN "Category" pc ON pc.id = c."parentId"
      ORDER BY p."createdAt" ASC`
    );

    const seqRes = await client.query<{ value: unknown }>(
      `SELECT value FROM "AppSetting" WHERE key = 'product_id_sequence'`
    );
    let storedSeq = 0;
    const rawVal = seqRes.rows[0]?.value;
    if (rawVal && typeof rawVal === "object" && !Array.isArray(rawVal)) {
      const n = (rawVal as Record<string, unknown>).lastSequence;
      if (typeof n === "number" && Number.isFinite(n)) {
        storedSeq = Math.max(0, Math.floor(n));
      }
    }

    let maxSeq = storedSeq;
    const usedIds = new Set<string>();
    for (const row of productsRes.rows) {
      usedIds.add(row.id);
      const match = /-(\d{4,})$/.exec(row.id);
      if (match) {
        const n = Number.parseInt(match[1], 10);
        if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
      }
    }

    let updatedCount = 0;
    for (const row of productsRes.rows) {
      if (PRODUCT_ID_REGEX.test(row.id)) continue;

      let nextSeq = maxSeq + 1;
      let newId = "";
      while (true) {
        newId = formatProductId({
          brandName: row.brandName,
          categoryName: row.parentCategoryName ?? row.categoryName,
          subcategoryName: row.parentCategoryName ? row.categoryName : undefined,
          sequence: nextSeq,
        });
        if (!usedIds.has(newId)) break;
        nextSeq += 1;
      }
      maxSeq = nextSeq;
      usedIds.add(newId);

      const tmpSlug = `${row.slug}-migrating-${nextSeq}`;
      if (hasSkuColumn) {
        await client.query(
          `INSERT INTO "Product" (
            id, name, slug, sku, description, specifications,
            "categoryId", "brandId", "retailPrice", "wholesalePrice",
            mrp, "taxRate", "minOrderQtyB2B", "isBestSeller",
            "isNewArrival", "isFeatured", "isActive", "createdAt", "updatedAt"
          ) VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $9, $10,
            $11, $12, $13, $14,
            $15, $16, $17, $18, $19
          )`,
          [
            newId,
            row.name,
            tmpSlug,
            newId,
            row.description,
            row.specifications ? JSON.stringify(row.specifications) : null,
            row.categoryId,
            row.brandId,
            row.retailPrice,
            row.wholesalePrice,
            row.mrp,
            row.taxRate,
            row.minOrderQtyB2B,
            row.isBestSeller,
            row.isNewArrival,
            row.isFeatured,
            row.isActive,
            row.createdAt,
            row.updatedAt,
          ]
        );
      } else {
        await client.query(
          `INSERT INTO "Product" (
            id, name, slug, description, specifications,
            "categoryId", "brandId", "retailPrice", "wholesalePrice",
            mrp, "taxRate", "minOrderQtyB2B", "isBestSeller",
            "isNewArrival", "isFeatured", "isActive", "createdAt", "updatedAt"
          ) VALUES (
            $1, $2, $3, $4, $5,
            $6, $7, $8, $9,
            $10, $11, $12, $13,
            $14, $15, $16, $17, $18
          )`,
          [
            newId,
            row.name,
            tmpSlug,
            row.description,
            row.specifications ? JSON.stringify(row.specifications) : null,
            row.categoryId,
            row.brandId,
            row.retailPrice,
            row.wholesalePrice,
            row.mrp,
            row.taxRate,
            row.minOrderQtyB2B,
            row.isBestSeller,
            row.isNewArrival,
            row.isFeatured,
            row.isActive,
            row.createdAt,
            row.updatedAt,
          ]
        );
      }

      for (const table of CHILD_TABLES_WITH_PRODUCT_ID) {
        await client.query(
          `UPDATE "${table}" SET "productId" = $1 WHERE "productId" = $2`,
          [newId, row.id]
        );
      }

      await client.query(`DELETE FROM "Product" WHERE id = $1`, [row.id]);
      await client.query(`UPDATE "Product" SET slug = $1 WHERE id = $2`, [
        row.slug,
        newId,
      ]);

      console.log(`Migrated ${row.id} -> ${newId} (${row.name})`);
      updatedCount += 1;
    }

    await client.query(
      `INSERT INTO "AppSetting" (key, value, "updatedAt")
       VALUES ('product_id_sequence', $1::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET value = $1::jsonb, "updatedAt" = NOW()`,
      [JSON.stringify({ lastSequence: maxSeq })]
    );

    await client.query("COMMIT");
    console.log(
      `Done. Updated ${updatedCount} product(s). Next sequence: ${maxSeq + 1}.`
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Product ID migration failed:", err);
  process.exit(1);
});
