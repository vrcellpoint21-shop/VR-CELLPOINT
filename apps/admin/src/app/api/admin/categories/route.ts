import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import {
  categoryCreateSchema,
  categoryUpdateSchema,
  slugify,
} from "@/features/catalog/services/catalog";

async function wouldCreateCycle(
  categoryId: string,
  nextParentId: string | null
): Promise<boolean> {
  if (!nextParentId) return false;
  if (nextParentId === categoryId) return true;

  const all = await prisma.category.findMany({
    select: { id: true, parentId: true },
  });
  const parentMap = new Map(all.map((c) => [c.id, c.parentId]));
  const visited = new Set<string>();
  let cursor: string | null | undefined = nextParentId;

  while (cursor) {
    if (cursor === categoryId) return true;
    if (visited.has(cursor)) break;
    visited.add(cursor);
    cursor = parentMap.get(cursor) ?? null;
  }
  return false;
}

let categoryColumnsEnsured = false;

async function ensureCategoryColumns() {
  if (categoryColumnsEnsured) return;
  try {
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Category"
      ADD COLUMN IF NOT EXISTS "brandId" TEXT,
      ADD COLUMN IF NOT EXISTS "code" TEXT,
      ADD COLUMN IF NOT EXISTS "bannerUrl" TEXT,
      ADD COLUMN IF NOT EXISTS "showInB2C" BOOLEAN NOT NULL DEFAULT true,
      ADD COLUMN IF NOT EXISTS "showInB2B" BOOLEAN NOT NULL DEFAULT true;
    `);
    categoryColumnsEnsured = true;
  } catch (err) {
    console.warn("ensureCategoryColumns skipped:", err);
  }
}

interface ExtraCategoryMeta {
  id: string;
  brandId: string | null;
  code: string | null;
  bannerUrl: string | null;
  showInB2C: boolean;
  showInB2B: boolean;
}

async function fetchCategoriesWithBrand() {
  await ensureCategoryColumns();
  const [categories, brands, extraRows] = await Promise.all([
    prisma.category.findMany({
      include: {
        parent: { select: { id: true, name: true } },
        _count: { select: { products: true, children: true } },
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.brand.findMany({
      select: { id: true, name: true },
    }),
    prisma
      .$queryRawUnsafe<ExtraCategoryMeta[]>(
        `SELECT id, "brandId", "code", "bannerUrl", COALESCE("showInB2C", true) AS "showInB2C", COALESCE("showInB2B", true) AS "showInB2B" FROM "Category"`
      )
      .catch(() => [] as ExtraCategoryMeta[]),
  ]);

  const brandNameById = new Map(brands.map((b) => [b.id, b.name]));
  const metaByCategoryId = new Map(extraRows.map((row) => [row.id, row]));

  return { categories, brandNameById, metaByCategoryId };
}

export async function GET() {
  try {
    const guard = await requireAdminSession("categories.read");
    if (!guard.ok) return guard.response;

    const { categories, brandNameById, metaByCategoryId } =
      await fetchCategoriesWithBrand();

    return NextResponse.json({
      categories: categories.map((c) => {
        const meta = metaByCategoryId.get(c.id);
        const brandId = meta?.brandId ?? null;
        return {
          id: c.id,
          name: c.name,
          slug: c.slug,
          code: meta?.code ?? "",
          description: c.description ?? "",
          parentId: c.parentId,
          parentName: c.parent?.name ?? null,
          brandId,
          brandName: brandId ? brandNameById.get(brandId) ?? null : null,
          imageUrl: c.imageUrl,
          bannerUrl: meta?.bannerUrl ?? null,
          sortOrder: c.sortOrder,
          isActive: c.isActive,
          showInB2C: meta?.showInB2C ?? true,
          showInB2B: meta?.showInB2B ?? true,
          productCount: c._count.products,
          childCount: c._count.children,
        };
      }),
    });
  } catch (error) {
    console.error("Failed to fetch categories:", error);
    return NextResponse.json(
      { error: "Unable to load categories." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const guard = await requireAdminSession("categories.write");
  if (!guard.ok) return guard.response;

  try {
    await ensureCategoryColumns();
    const raw = await request.json();
    const parsed = categoryCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid category data." },
        { status: 400 }
      );
    }

    const baseSlug = slugify(parsed.data.name);
    let slug = baseSlug;
    const existing = await prisma.category.findUnique({ where: { slug } });
    if (existing) {
      // Allow same name under a different parent by disambiguating slug, or reject if exact same parent
      if ((existing.parentId ?? null) === (parsed.data.parentId ?? null)) {
        return NextResponse.json(
          { error: "A category with this name already exists at this level." },
          { status: 409 }
        );
      }
      slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
    }

    const created = await prisma.category.create({
      data: {
        name: parsed.data.name,
        slug,
        description: parsed.data.description || null,
        parentId: parsed.data.parentId || null,
        imageUrl: parsed.data.imageUrl || null,
        sortOrder: parsed.data.sortOrder,
        isActive: parsed.data.isActive,
      },
    });

    await prisma.$executeRawUnsafe(
      `UPDATE "Category" SET "brandId" = $1, "code" = $2, "bannerUrl" = $3, "showInB2C" = $4, "showInB2B" = $5 WHERE id = $6`,
      parsed.data.brandId || null,
      parsed.data.code || null,
      parsed.data.bannerUrl || null,
      parsed.data.showInB2C,
      parsed.data.showInB2B,
      created.id
    );

    return NextResponse.json({ category: created }, { status: 201 });
  } catch (error) {
    console.error("Failed to create category:", error);
    return NextResponse.json(
      { error: "Unable to create category." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const guard = await requireAdminSession("categories.write");
  if (!guard.ok) return guard.response;

  try {
    await ensureCategoryColumns();
    const raw = (await request.json()) as { orderedIds?: unknown };

    // Batch drag-and-drop reorder within a sibling group
    if (Array.isArray(raw?.orderedIds)) {
      const ids = raw.orderedIds.filter(
        (v): v is string => typeof v === "string" && v.trim().length > 0
      );
      if (ids.length === 0) {
        return NextResponse.json({ error: "orderedIds is required." }, { status: 400 });
      }
      await prisma.$transaction(
        ids.map((id, index) =>
          prisma.category.update({
            where: { id },
            data: { sortOrder: index },
          })
        )
      );
      return NextResponse.json({ ok: true, reordered: ids.length });
    }

    const parsed = categoryUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid category update." },
        { status: 400 }
      );
    }

    const { id, ...fields } = parsed.data;

    if (fields.parentId !== undefined) {
      const cycle = await wouldCreateCycle(id, fields.parentId || null);
      if (cycle) {
        return NextResponse.json(
          { error: "Circular parent-child relationship is not allowed." },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.category.update({
      where: { id },
      data: {
        ...(fields.name ? { name: fields.name, slug: slugify(fields.name) } : {}),
        ...(fields.description !== undefined
          ? { description: fields.description || null }
          : {}),
        ...(fields.parentId !== undefined ? { parentId: fields.parentId || null } : {}),
        ...(fields.imageUrl !== undefined ? { imageUrl: fields.imageUrl || null } : {}),
        ...(fields.sortOrder !== undefined ? { sortOrder: fields.sortOrder } : {}),
        ...(fields.isActive !== undefined ? { isActive: fields.isActive } : {}),
      },
    });

    if (
      fields.brandId !== undefined ||
      fields.code !== undefined ||
      fields.bannerUrl !== undefined ||
      fields.showInB2C !== undefined ||
      fields.showInB2B !== undefined
    ) {
      const sets: string[] = [];
      const vals: unknown[] = [];
      if (fields.brandId !== undefined) {
        vals.push(fields.brandId || null);
        sets.push(`"brandId" = $${vals.length}`);
      }
      if (fields.code !== undefined) {
        vals.push(fields.code || null);
        sets.push(`"code" = $${vals.length}`);
      }
      if (fields.bannerUrl !== undefined) {
        vals.push(fields.bannerUrl || null);
        sets.push(`"bannerUrl" = $${vals.length}`);
      }
      if (fields.showInB2C !== undefined) {
        vals.push(fields.showInB2C);
        sets.push(`"showInB2C" = $${vals.length}`);
      }
      if (fields.showInB2B !== undefined) {
        vals.push(fields.showInB2B);
        sets.push(`"showInB2B" = $${vals.length}`);
      }
      vals.push(id);
      await prisma.$executeRawUnsafe(
        `UPDATE "Category" SET ${sets.join(", ")} WHERE id = $${vals.length}`,
        ...vals
      );
    }

    return NextResponse.json({ category: updated });
  } catch (error) {
    console.error("Failed to update category:", error);
    return NextResponse.json(
      { error: "Unable to update category." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const guard = await requireAdminSession("categories.write");
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Category id is required." }, { status: 400 });
  }

  const [productCount, childCount] = await Promise.all([
    prisma.product.count({ where: { categoryId: id } }),
    prisma.category.count({ where: { parentId: id } }),
  ]);

  if (productCount > 0 || childCount > 0) {
    const reasons: string[] = [];
    if (productCount > 0) {
      reasons.push(`${productCount} linked product${productCount === 1 ? "" : "s"}`);
    }
    if (childCount > 0) {
      reasons.push(`${childCount} subcategor${childCount === 1 ? "y" : "ies"}`);
    }
    return NextResponse.json(
      {
        error: `Cannot delete this category because it has ${reasons.join(
          " and "
        )}. Reassign or remove them first, or deactivate it instead.`,
        productCount,
        childCount,
      },
      { status: 409 }
    );
  }

  await prisma.category.delete({ where: { id } });
  return NextResponse.json({ ok: true, deleted: true });
}
