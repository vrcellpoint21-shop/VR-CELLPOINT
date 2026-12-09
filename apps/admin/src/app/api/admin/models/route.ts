import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import {
  mobileBrandCreateSchema,
  mobileModelCreateSchema,
  slugify,
} from "@/features/catalog/services/catalog";

const patchSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("brand"),
    id: z.string().trim().min(1),
    name: z.string().trim().min(2).optional(),
    logoUrl: z.string().trim().max(750000).optional().nullable(),
    isActive: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal("model"),
    id: z.string().trim().min(1),
    mobileBrandId: z.string().trim().min(1).optional(),
    name: z.string().trim().min(1).optional(),
    modelCode: z.string().trim().optional().nullable(),
    isActive: z.boolean().optional(),
  }),
]);

export async function GET() {
  try {
    const guard = await requireAdminSession("models.read");
    if (!guard.ok) return guard.response;

    const mobileBrands = await prisma.mobileBrand.findMany({
      include: {
        models: {
          orderBy: { name: "asc" },
        },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ mobileBrands });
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
          logoUrl: typeof raw.logoUrl === "string" ? raw.logoUrl : null,
        },
      });
      return NextResponse.json({ mobileBrand: created }, { status: 201 });
    }

    const parsed = mobileModelCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid mobile model." },
        { status: 400 }
      );
    }

    const created = await prisma.mobileModel.create({
      data: {
        mobileBrandId: parsed.data.mobileBrandId,
        name: parsed.data.name,
        modelCode: parsed.data.modelCode || null,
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
      const { id, name, logoUrl, isActive } = parsed.data;
      const updated = await prisma.mobileBrand.update({
        where: { id },
        data: {
          ...(name !== undefined ? { name, slug: slugify(name) } : {}),
          ...(logoUrl !== undefined ? { logoUrl: logoUrl ?? null } : {}),
          ...(isActive !== undefined ? { isActive } : {}),
        },
      });
      return NextResponse.json({ mobileBrand: updated });
    }

    const { id, mobileBrandId, name, modelCode, isActive } = parsed.data;
    const updated = await prisma.mobileModel.update({
      where: { id },
      data: {
        ...(mobileBrandId !== undefined ? { mobileBrandId } : {}),
        ...(name !== undefined ? { name } : {}),
        ...(modelCode !== undefined ? { modelCode: modelCode || null } : {}),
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
      if (compatCount === 0) {
        await prisma.mobileModel.delete({ where: { id } });
        return NextResponse.json({ ok: true, deleted: true });
      }
      await prisma.mobileModel.update({
        where: { id },
        data: { isActive: false },
      });
      return NextResponse.json({ ok: true, softDeleted: true });
    }

    const modelCount = await prisma.mobileModel.count({
      where: { mobileBrandId: id },
    });
    if (modelCount === 0) {
      await prisma.mobileBrand.delete({ where: { id } });
      return NextResponse.json({ ok: true, deleted: true });
    }
    await prisma.mobileBrand.update({
      where: { id },
      data: { isActive: false },
    });
    return NextResponse.json({ ok: true, softDeleted: true });
  } catch (error) {
    console.error("Failed to delete mobile brand/model:", error);
    return NextResponse.json(
      { error: "Unable to delete mobile brand or model." },
      { status: 500 }
    );
  }
}
