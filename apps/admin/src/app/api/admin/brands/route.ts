import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import { brandCreateSchema, brandUpdateSchema, slugify } from "@/features/catalog/services/catalog";

export async function GET() {
  try {
    const guard = await requireAdminSession("brands.read");
    if (!guard.ok) return guard.response;

    const brands = await prisma.brand.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({
      brands: brands.map((b) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        logoUrl: b.logoUrl,
        isFeatured: b.isFeatured,
        isActive: b.isActive,
        productCount: b._count.products,
      })),
    });
  } catch (error) {
    console.error("Failed to fetch brands:", error);
    return NextResponse.json(
      { error: "Unable to load brands." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const guard = await requireAdminSession("brands.write");
  if (!guard.ok) return guard.response;

  try {
    const raw = await request.json();
    const parsed = brandCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid brand data." },
        { status: 400 }
      );
    }

    const slug = slugify(parsed.data.name);
    const existing = await prisma.brand.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json(
        { error: "A brand with this name already exists." },
        { status: 409 }
      );
    }

    const created = await prisma.brand.create({
      data: {
        name: parsed.data.name,
        slug,
        logoUrl: parsed.data.logoUrl ?? null,
        isFeatured: parsed.data.isFeatured,
      },
    });

    return NextResponse.json({ brand: created }, { status: 201 });
  } catch (error) {
    console.error("Failed to create brand:", error);
    return NextResponse.json(
      { error: "Unable to create brand." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const guard = await requireAdminSession("brands.write");
  if (!guard.ok) return guard.response;

  try {
    const raw = await request.json();
    const parsed = brandUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid brand update." },
        { status: 400 }
      );
    }

    const updated = await prisma.brand.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.name !== undefined
          ? { name: parsed.data.name, slug: slugify(parsed.data.name) }
          : {}),
        ...(parsed.data.logoUrl !== undefined
          ? { logoUrl: parsed.data.logoUrl ?? null }
          : {}),
        ...(parsed.data.isFeatured !== undefined
          ? { isFeatured: parsed.data.isFeatured }
          : {}),
        ...(parsed.data.isActive !== undefined
          ? { isActive: parsed.data.isActive }
          : {}),
      },
    });

    if (parsed.data.logoUrl !== undefined) {
      await prisma.mobileBrand.updateMany({
        where: { slug: updated.slug },
        data: { logoUrl: parsed.data.logoUrl ?? null },
      });
    }

    return NextResponse.json({ brand: updated });
  } catch (error) {
    console.error("Failed to update brand:", error);
    return NextResponse.json(
      { error: "Unable to update brand." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const guard = await requireAdminSession("brands.write");
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Brand id is required." }, { status: 400 });
  }

  const productCount = await prisma.product.count({ where: { brandId: id } });
  if (productCount === 0) {
    await prisma.brand.delete({ where: { id } });
    return NextResponse.json({ ok: true, deleted: true });
  }

  await prisma.brand.update({
    where: { id },
    data: { isActive: false },
  });

  return NextResponse.json({ ok: true, softDeleted: true });
}
