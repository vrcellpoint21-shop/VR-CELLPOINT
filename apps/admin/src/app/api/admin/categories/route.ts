import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import {
  categoryCreateSchema,
  categoryUpdateSchema,
  slugify,
} from "@/features/catalog/services/catalog";

export async function GET() {
  try {
    const guard = await requireAdminSession("categories.read");
    if (!guard.ok) return guard.response;

    const categories = await prisma.category.findMany({
      include: {
        parent: { select: { id: true, name: true } },
        _count: { select: { products: true } },
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });

    return NextResponse.json({
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        parentId: c.parentId,
        parentName: c.parent?.name ?? null,
        imageUrl: c.imageUrl,
        sortOrder: c.sortOrder,
        isActive: c.isActive,
        productCount: c._count.products,
      })),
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
    const raw = await request.json();
    const parsed = categoryCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid category data." },
        { status: 400 }
      );
    }

    const slug = slugify(parsed.data.name);
    const existing = await prisma.category.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json(
        { error: "A category with this name already exists." },
        { status: 409 }
      );
    }

    const created = await prisma.category.create({
      data: {
        name: parsed.data.name,
        slug,
        parentId: parsed.data.parentId || null,
        imageUrl: parsed.data.imageUrl || null,
        sortOrder: parsed.data.sortOrder,
      },
    });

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
    const raw = await request.json();
    const parsed = categoryUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid category update." },
        { status: 400 }
      );
    }

    const { id, ...fields } = parsed.data;
    const updated = await prisma.category.update({
      where: { id },
      data: {
        ...(fields.name ? { name: fields.name, slug: slugify(fields.name) } : {}),
        ...(fields.parentId !== undefined ? { parentId: fields.parentId || null } : {}),
        ...(fields.imageUrl !== undefined ? { imageUrl: fields.imageUrl || null } : {}),
        ...(fields.sortOrder !== undefined ? { sortOrder: fields.sortOrder } : {}),
        ...(fields.isActive !== undefined ? { isActive: fields.isActive } : {}),
      },
    });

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

  if (productCount === 0 && childCount === 0) {
    await prisma.category.delete({ where: { id } });
    return NextResponse.json({ ok: true, deleted: true });
  }

  await prisma.category.update({
    where: { id },
    data: { isActive: false },
  });

  return NextResponse.json({ ok: true, softDeleted: true });
}
