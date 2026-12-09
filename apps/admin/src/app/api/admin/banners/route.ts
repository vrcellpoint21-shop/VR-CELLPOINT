import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";

const PLACEMENT_VALUES = [
  "HERO_CAROUSEL",
  "DEAL_STRIP",
  "MID_SHOWCASE",
  "SPOTLIGHT",
  "BOTTOM_PROMO",
] as const;

type BannerPlacement = (typeof PLACEMENT_VALUES)[number];
const PLACEMENT_KEY = "banner_placements";

const createBannerSchema = z.object({
  title: z.string().trim().min(2, "Banner title is required."),
  subtitle: z.string().trim().optional().nullable(),
  badgeText: z.string().trim().optional().nullable(),
  imageUrl: z.string().trim().min(1, "Image URL is required."),
  targetType: z.string().trim().optional().nullable(),
  targetValue: z.string().trim().optional().nullable(),
  placement: z.enum(PLACEMENT_VALUES).optional().default("HERO_CAROUSEL"),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

const patchBannerSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(2).optional(),
  subtitle: z.string().trim().optional().nullable(),
  badgeText: z.string().trim().optional().nullable(),
  imageUrl: z.string().trim().min(1).optional(),
  targetType: z.string().trim().optional().nullable(),
  targetValue: z.string().trim().optional().nullable(),
  placement: z.enum(PLACEMENT_VALUES).optional(),
  sortOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

async function getPlacementMap(): Promise<Record<string, BannerPlacement>> {
  const setting = await prisma.appSetting.findUnique({
    where: { key: PLACEMENT_KEY },
    select: { value: true },
  });
  if (!setting || typeof setting.value !== "object" || setting.value === null) {
    return {};
  }
  return setting.value as Record<string, BannerPlacement>;
}

async function savePlacement(id: string, placement: BannerPlacement) {
  const map = await getPlacementMap();
  map[id] = placement;
  await prisma.appSetting.upsert({
    where: { key: PLACEMENT_KEY },
    create: { key: PLACEMENT_KEY, value: map },
    update: { value: map },
  });
}

export async function GET() {
  try {
    const guard = await requireAdminSession("banners.read");
    if (!guard.ok) return guard.response;

    const [banners, placements] = await Promise.all([
      prisma.banner.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      }),
      getPlacementMap(),
    ]);

    return NextResponse.json({
      banners: banners.map((b) => ({
        ...b,
        placement: placements[b.id] ?? "HERO_CAROUSEL",
      })),
    });
  } catch (error) {
    console.error("Failed to fetch banners:", error);
    return NextResponse.json(
      { error: "Unable to load banners." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireAdminSession("banners.write");
    if (!guard.ok) return guard.response;

    const raw = await request.json();
    const parsed = createBannerSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid banner data." },
        { status: 400 }
      );
    }

    const banner = await prisma.$transaction(async (tx) => {
      const created = await tx.banner.create({
        data: {
          title: parsed.data.title,
          subtitle: parsed.data.subtitle || null,
          badgeText: parsed.data.badgeText || null,
          imageUrl: parsed.data.imageUrl,
          targetType: parsed.data.targetType || "CATEGORY",
          targetValue: parsed.data.targetValue || null,
          sortOrder: parsed.data.sortOrder,
          isActive: parsed.data.isActive,
        },
      });
      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: guard.session.sub,
          action: "BANNER_CREATED",
          entityType: "Banner",
          entityId: created.id,
        },
      });
      return created;
    });

    await savePlacement(banner.id, parsed.data.placement);

    return NextResponse.json(
      { banner: { ...banner, placement: parsed.data.placement } },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to create banner:", error);
    return NextResponse.json(
      { error: "Unable to create banner." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const guard = await requireAdminSession("banners.write");
    if (!guard.ok) return guard.response;

    const raw = await request.json();
    const parsed = patchBannerSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid banner update." },
        { status: 400 }
      );
    }

    const { id, placement, ...fields } = parsed.data;
    const banner = await prisma.$transaction(async (tx) => {
      const updated = await tx.banner.update({
        where: { id },
        data: fields,
      });
      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: guard.session.sub,
          action: "BANNER_UPDATED",
          entityType: "Banner",
          entityId: updated.id,
        },
      });
      return updated;
    });

    if (placement) {
      await savePlacement(id, placement);
    }

    const placements = await getPlacementMap();

    return NextResponse.json({
      banner: { ...banner, placement: placements[id] ?? "HERO_CAROUSEL" },
    });
  } catch (error) {
    console.error("Failed to update banner:", error);
    return NextResponse.json(
      { error: "Unable to update banner." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const guard = await requireAdminSession("banners.write");
    if (!guard.ok) return guard.response;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "Banner id is required." },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.banner.delete({ where: { id } });
      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: guard.session.sub,
          action: "BANNER_DELETED",
          entityType: "Banner",
          entityId: id,
        },
      });
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to delete banner:", error);
    return NextResponse.json(
      { error: "Unable to delete banner." },
      { status: 500 }
    );
  }
}
