import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import {
  mobileBrandCreateSchema,
  mobileModelCreateSchema,
  slugify,
} from "@/features/catalog/services/catalog";

let mobileBrandImageColumnEnsured = false;

async function ensureMobileBrandImageColumn() {
  if (mobileBrandImageColumnEnsured) return;
  try {
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "MobileBrand"
      ADD COLUMN IF NOT EXISTS "mobileImageUrl" TEXT;
    `);
    mobileBrandImageColumnEnsured = true;
  } catch (err) {
    console.warn("ensureMobileBrandImageColumn skipped:", err);
  }
}

const patchSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("brand"),
    id: z.string().trim().min(1),
    name: z.string().trim().min(2).optional(),
    logoUrl: z.string().trim().max(750000).optional().nullable(),
    mobileImageUrl: z.string().trim().max(750000).optional().nullable(),
    isActive: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal("model"),
    id: z.string().trim().min(1),
    mobileBrandId: z.string().trim().min(1).optional(),
    name: z.string().trim().min(1).optional(),
    isActive: z.boolean().optional(),
  }),
]);

export async function GET() {
  try {
    const guard = await requireAdminSession("models.read");
    if (!guard.ok) return guard.response;

    await ensureMobileBrandImageColumn();
    const [mobileBrands, extraRows] = await Promise.all([
      prisma.mobileBrand.findMany({
        include: {
          models: {
            where: { parentId: null },
            orderBy: { name: "asc" },
          },
        },
        orderBy: { name: "asc" },
      }),
      prisma
        .$queryRawUnsafe<Array<{ id: string; mobileImageUrl: string | null }>>(
          `SELECT id, "mobileImageUrl" FROM "MobileBrand"`
        )
        .catch(() => [] as Array<{ id: string; mobileImageUrl: string | null }>),
    ]);

    const mobileImgById = new Map(extraRows.map((r) => [r.id, r.mobileImageUrl]));

    return NextResponse.json({
      mobileBrands: mobileBrands.map((b) => ({
        ...b,
        mobileImageUrl: mobileImgById.get(b.id) ?? null,
      })),
    });
  } catch (error) {
    console.error("Failed to fetch mobile brands & models:", error);
    return NextResponse.json(
      { error: "Unable to load mobile brands and models." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const guard = await requireAdminSession("models.write");
  if (!guard.ok) return guard.response;

  try {
    const raw = (await request.json()) as {
      kind?: "brand" | "model";
      logoUrl?: string | null;
    };

    if (raw.kind === "brand") {
      const parsed = mobileBrandCreateSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid mobile brand." },
          { status: 400 }
        );
      }

      const slug = slugify(parsed.data.name);
      const existing = await prisma.mobileBrand.findUnique({ where: { slug } });
      if (existing) {
        return NextResponse.json(
          { error: "Mobile brand already exists." },
          { status: 409 }
        );
      }

      const created = await prisma.mobileBrand.create({
        data: {
          name: parsed.data.name,
          slug,
          logoUrl: parsed.data.logoUrl ?? null,
          isActive: parsed.data.isActive,
        },
      });
      const mImg =
        typeof (raw as { mobileImageUrl?: unknown }).mobileImageUrl === "string"
          ? ((raw as { mobileImageUrl: string }).mobileImageUrl.trim() || null)
          : null;
      if ((raw as { mobileImageUrl?: unknown }).mobileImageUrl !== undefined) {
        await ensureMobileBrandImageColumn();
        await prisma.$executeRawUnsafe(
          `UPDATE "MobileBrand" SET "mobileImageUrl" = $1 WHERE id = $2`,
          mImg,
          created.id
        );
      }

      // Keep Brand table in sync so Add Product & Home Screen always see the brand
      const syncedBrand = await prisma.brand.upsert({
        where: { slug },
        update: {
          name: parsed.data.name,
          logoUrl: parsed.data.logoUrl ?? null,
          isActive: parsed.data.isActive,
        },
        create: {
          name: parsed.data.name,
          slug,
          code: slug.toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 20) || null,
          brandType: "OEM",
          logoUrl: parsed.data.logoUrl ?? null,
          isActive: parsed.data.isActive,
        },
      });
      if ((raw as { mobileImageUrl?: unknown }).mobileImageUrl !== undefined) {
        await prisma
          .$executeRawUnsafe(
            `UPDATE "Brand" SET "mobileImageUrl" = $1 WHERE id = $2`,
            mImg,
            syncedBrand.id
          )
          .catch(() => {});
      }

      return NextResponse.json({ mobileBrand: created }, { status: 201 });
    }

    const parsed = mobileModelCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid mobile model." },
        { status: 400 }
      );
    }

    const duplicate = await prisma.mobileModel.findFirst({
      where: {
        mobileBrandId: parsed.data.mobileBrandId,
        name: { equals: parsed.data.name, mode: "insensitive" },
      },
    });
    if (duplicate) {
      return NextResponse.json(
        { error: `"${parsed.data.name}" already exists under this brand.` },
        { status: 409 }
      );
    }

    const created = await prisma.mobileModel.create({
      data: {
        mobileBrandId: parsed.data.mobileBrandId,
        parentId: null,
        name: parsed.data.name,
        modelCode: null,
        isActive: parsed.data.isActive,
      },
    });
    return NextResponse.json({ mobileModel: created }, { status: 201 });
  } catch (error) {
    console.error("Failed to create mobile brand/model:", error);
    return NextResponse.json(
      { error: "Unable to create mobile brand or model." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const guard = await requireAdminSession("models.write");
  if (!guard.ok) return guard.response;

  try {
    const raw = await request.json();
    const parsed = patchSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload." },
        { status: 400 }
      );
    }

    if (parsed.data.kind === "brand") {
      const { id, name, logoUrl, mobileImageUrl, isActive } = parsed.data;
      if (name !== undefined) {
        const nextSlug = slugify(name);
        const conflict = await prisma.mobileBrand.findFirst({
          where: { slug: nextSlug, id: { not: id } },
        });
        if (conflict) {
          return NextResponse.json(
            { error: "Another mobile brand with this name already exists." },
            { status: 409 }
          );
        }
      }
      const updated = await prisma.mobileBrand.update({
        where: { id },
        data: {
          ...(name !== undefined ? { name, slug: slugify(name) } : {}),
          ...(logoUrl !== undefined ? { logoUrl: logoUrl ?? null } : {}),
          ...(isActive !== undefined ? { isActive } : {}),
        },
      });
      if (mobileImageUrl !== undefined) {
        await ensureMobileBrandImageColumn();
        await prisma.$executeRawUnsafe(
          `UPDATE "MobileBrand" SET "mobileImageUrl" = $1 WHERE id = $2`,
          mobileImageUrl ?? null,
          id
        );
      }

      // Keep Brand table in sync on update
      const syncedBrand = await prisma.brand.upsert({
        where: { slug: updated.slug },
        update: {
          ...(name !== undefined ? { name: updated.name } : {}),
          ...(logoUrl !== undefined ? { logoUrl: updated.logoUrl } : {}),
          ...(isActive !== undefined ? { isActive: updated.isActive } : {}),
        },
        create: {
          name: updated.name,
          slug: updated.slug,
          code: updated.slug.toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 20) || null,
          brandType: "OEM",
          logoUrl: updated.logoUrl,
          isActive: updated.isActive,
        },
      });
      if (mobileImageUrl !== undefined) {
        await prisma
          .$executeRawUnsafe(
            `UPDATE "Brand" SET "mobileImageUrl" = $1 WHERE id = $2`,
            mobileImageUrl ?? null,
            syncedBrand.id
          )
          .catch(() => {});
      }

      return NextResponse.json({ mobileBrand: updated });
    }

    const { id, mobileBrandId, name, isActive } = parsed.data;
    if (name !== undefined && mobileBrandId !== undefined) {
      const conflict = await prisma.mobileModel.findFirst({
        where: {
          mobileBrandId,
          name: { equals: name, mode: "insensitive" },
          id: { not: id },
        },
      });
      if (conflict) {
        return NextResponse.json(
          { error: `"${name}" already exists under this brand.` },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.mobileModel.update({
      where: { id },
      data: {
        ...(mobileBrandId !== undefined ? { mobileBrandId } : {}),
        ...(name !== undefined ? { name } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
      },
    });
    return NextResponse.json({ mobileModel: updated });
  } catch (error) {
    console.error("Failed to update mobile brand/model:", error);
    return NextResponse.json(
      { error: "Unable to update mobile brand or model." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const guard = await requireAdminSession("models.write");
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind");
  const id = searchParams.get("id");
  if (!id || (kind !== "brand" && kind !== "model")) {
    return NextResponse.json(
      { error: "Valid kind (brand|model) and id are required." },
      { status: 400 }
    );
  }

  try {
    if (kind === "model") {
      const compatCount = await prisma.productCompatibility.count({
        where: { mobileModelId: id },
      });
      if (compatCount > 0) {
        return NextResponse.json(
          {
            error: `Cannot delete because it has ${compatCount} linked product(s). Remove them first or deactivate it instead.`,
          },
          { status: 409 }
        );
      }
      await prisma.mobileModel.delete({ where: { id } });
      return NextResponse.json({ ok: true, deleted: true });
    }

    const modelCount = await prisma.mobileModel.count({
      where: { mobileBrandId: id },
    });
    if (modelCount > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete this brand because ${modelCount} model(s) exist under it. Remove them first or deactivate the brand.`,
        },
        { status: 409 }
      );
    }

    await prisma.mobileBrand.delete({ where: { id } });
    return NextResponse.json({ ok: true, deleted: true });
  } catch (error) {
    console.error("Failed to delete mobile brand/model:", error);
    return NextResponse.json(
      { error: "Unable to delete mobile brand or model." },
      { status: 500 }
    );
  }
}
