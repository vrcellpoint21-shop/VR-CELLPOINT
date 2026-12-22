import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import {
  brandCreateSchema,
  brandUpdateSchema,
  slugify,
} from "@/features/catalog/services/catalog";

const HOME_TOP_BRANDS_KEY = "home_top_brands";
const MAX_HOME_TOP_BRANDS = 8;

let ensuredBrandMobileImageColumn = false;
async function ensureBrandMobileImageColumn() {
  if (ensuredBrandMobileImageColumn) return;
  await prisma.$executeRawUnsafe(
    `ALTER TABLE "Brand" ADD COLUMN IF NOT EXISTS "mobileImageUrl" TEXT`
  );
  ensuredBrandMobileImageColumn = true;
}

async function getHomeTopBrandIds(): Promise<string[]> {
  const setting = await prisma.appSetting.findUnique({
    where: { key: HOME_TOP_BRANDS_KEY },
    select: { value: true },
  });
  if (
    setting?.value &&
    typeof setting.value === "object" &&
    "brandIds" in setting.value &&
    Array.isArray((setting.value as { brandIds?: unknown }).brandIds)
  ) {
    return (setting.value as { brandIds: unknown[] }).brandIds
      .filter((id): id is string => typeof id === "string" && id.trim().length > 0)
      .slice(0, MAX_HOME_TOP_BRANDS);
  }
  return [];
}

async function saveHomeTopBrandIds(brandIds: string[]): Promise<string[]> {
  const deduped = Array.from(new Set(brandIds)).slice(0, MAX_HOME_TOP_BRANDS);
  await prisma.appSetting.upsert({
    where: { key: HOME_TOP_BRANDS_KEY },
    update: { value: { brandIds: deduped } },
    create: { key: HOME_TOP_BRANDS_KEY, value: { brandIds: deduped } },
  });
  return deduped;
}

export async function GET() {
  try {
    const guard = await requireAdminSession("brands.read");
    if (!guard.ok) return guard.response;

    await ensureBrandMobileImageColumn();

    const [brands, mobileImgRows, homeBrandIds] = await Promise.all([
      prisma.brand.findMany({
        include: { _count: { select: { products: true } } },
        orderBy: { name: "asc" },
      }),
      prisma
        .$queryRawUnsafe<Array<{ id: string; mobileImageUrl: string | null }>>(
          `SELECT id, "mobileImageUrl" FROM "Brand"`
        )
        .catch(() => [] as Array<{ id: string; mobileImageUrl: string | null }>),
      getHomeTopBrandIds(),
    ]);

    const mobileImgMap = new Map(
      mobileImgRows.map((r) => [r.id, r.mobileImageUrl])
    );
    const homeOrderMap = new Map(homeBrandIds.map((id, idx) => [id, idx + 1]));

    return NextResponse.json({
      homeBrandIds,
      brands: brands.map((b) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        brandType: b.brandType === "Aftermarket" ? "Aftermarket" : "OEM",
        description: b.description ?? "",
        logoUrl: b.logoUrl,
        mobileImageUrl: mobileImgMap.get(b.id) ?? null,
        isFeatured: b.isFeatured,
        isActive: b.isActive,
        isHomeTop: homeOrderMap.has(b.id),
        homeOrder: homeOrderMap.get(b.id) ?? null,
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

    const existingSlug = await prisma.brand.findUnique({ where: { slug } });
    if (existingSlug) {
      return NextResponse.json(
        { error: "A brand with this name already exists." },
        { status: 409 }
      );
    }

    await ensureBrandMobileImageColumn();

    if (parsed.data.showOnHome) {
      const currentHomeIds = await getHomeTopBrandIds();
      if (currentHomeIds.length >= MAX_HOME_TOP_BRANDS) {
        return NextResponse.json(
          {
            error: `Maximum ${MAX_HOME_TOP_BRANDS} brands can be selected for the Home Screen. Remove one first.`,
          },
          { status: 400 }
        );
      }
    }

    const created = await prisma.brand.create({
      data: {
        name: parsed.data.name,
        slug,
        code: null,
        brandType: parsed.data.brandType,
        description: parsed.data.description || null,
        logoUrl: parsed.data.logoUrl ?? null,
        isFeatured: parsed.data.isFeatured,
        isActive: parsed.data.isActive,
      },
    });

    if (parsed.data.mobileImageUrl !== undefined) {
      await prisma.$executeRawUnsafe(
        `UPDATE "Brand" SET "mobileImageUrl" = $1 WHERE id = $2`,
        parsed.data.mobileImageUrl ?? null,
        created.id
      );
    }

    if (parsed.data.showOnHome) {
      const currentHomeIds = await getHomeTopBrandIds();
      await saveHomeTopBrandIds([...currentHomeIds, created.id]);
    }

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

    if (parsed.data.name !== undefined) {
      const nextSlug = slugify(parsed.data.name);
      const conflict = await prisma.brand.findFirst({
        where: { slug: nextSlug, id: { not: parsed.data.id } },
      });
      if (conflict) {
        return NextResponse.json(
          { error: "Another brand with this name already exists." },
          { status: 409 }
        );
      }
    }

    await ensureBrandMobileImageColumn();

    if (parsed.data.showOnHome === true) {
      const currentHomeIds = await getHomeTopBrandIds();
      if (
        !currentHomeIds.includes(parsed.data.id) &&
        currentHomeIds.length >= MAX_HOME_TOP_BRANDS
      ) {
        return NextResponse.json(
          {
            error: `Maximum ${MAX_HOME_TOP_BRANDS} brands can be selected for the Home Screen. Remove one first.`,
          },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.brand.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.name !== undefined
          ? { name: parsed.data.name, slug: slugify(parsed.data.name) }
          : {}),
        ...(parsed.data.brandType !== undefined
          ? { brandType: parsed.data.brandType }
          : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description || null }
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

    if (parsed.data.mobileImageUrl !== undefined) {
      await prisma.$executeRawUnsafe(
        `UPDATE "Brand" SET "mobileImageUrl" = $1 WHERE id = $2`,
        parsed.data.mobileImageUrl ?? null,
        updated.id
      );
      await prisma
        .$executeRawUnsafe(
          `UPDATE "MobileBrand" SET "mobileImageUrl" = $1 WHERE slug = $2`,
          parsed.data.mobileImageUrl ?? null,
          updated.slug
        )
        .catch(() => {});
    }

    if (parsed.data.logoUrl !== undefined) {
      await prisma.mobileBrand.updateMany({
        where: { slug: updated.slug },
        data: { logoUrl: parsed.data.logoUrl ?? null },
      });
    }

    if (parsed.data.showOnHome !== undefined) {
      const currentHomeIds = await getHomeTopBrandIds();
      const nextHomeIds = parsed.data.showOnHome
        ? currentHomeIds.includes(updated.id)
          ? currentHomeIds
          : [...currentHomeIds, updated.id]
        : currentHomeIds.filter((id) => id !== updated.id);
      await saveHomeTopBrandIds(nextHomeIds);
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
  if (productCount > 0) {
    return NextResponse.json(
      {
        error: `Cannot delete this brand because ${productCount} product${
          productCount === 1 ? " is" : "s are"
        } linked to it. Deactivate it instead.`,
      },
      { status: 409 }
    );
  }

  await prisma.brand.delete({ where: { id } });

  const currentHomeIds = await getHomeTopBrandIds();
  if (currentHomeIds.includes(id)) {
    await saveHomeTopBrandIds(currentHomeIds.filter((bId) => bId !== id));
  }

  return NextResponse.json({ ok: true, deleted: true });
}

export async function PUT(request: Request) {
  const guard = await requireAdminSession("brands.write");
  if (!guard.ok) return guard.response;

  try {
    const raw = (await request.json()) as { homeBrandIds?: unknown };
    if (!Array.isArray(raw.homeBrandIds)) {
      return NextResponse.json(
        { error: "homeBrandIds must be an array." },
        { status: 400 }
      );
    }

    const ids = raw.homeBrandIds.filter(
      (id): id is string => typeof id === "string" && id.trim().length > 0
    );
    if (ids.length > MAX_HOME_TOP_BRANDS) {
      return NextResponse.json(
        { error: `Maximum ${MAX_HOME_TOP_BRANDS} brands can be selected for the Home Screen.` },
        { status: 400 }
      );
    }

    const saved = await saveHomeTopBrandIds(ids);
    return NextResponse.json({ homeBrandIds: saved });
  } catch (error) {
    console.error("Failed to update home top brands:", error);
    return NextResponse.json(
      { error: "Unable to update home top brands." },
      { status: 500 }
    );
  }
}
