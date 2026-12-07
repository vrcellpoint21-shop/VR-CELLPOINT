import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/admin-guard";
import { brandCreateSchema, slugify } from "@/lib/catalog";

export async function GET() {
  try {
    const brands = await prisma.brand.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({
      brands: brands.map((b) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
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

export async function DELETE(request: Request) {
  const guard = await requireAdminSession("brands.write");
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Brand id is required." }, { status: 400 });
  }

  await prisma.brand.update({
    where: { id },
    data: { isActive: false },
  });

  return NextResponse.json({ ok: true });
}
