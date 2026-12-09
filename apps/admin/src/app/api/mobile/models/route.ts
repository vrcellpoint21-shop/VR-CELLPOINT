import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const brand = searchParams.get("brand")?.trim() ?? "";

    const [models, spareBrands] = await Promise.all([
      prisma.mobileModel.findMany({
        where: {
          isActive: true,
          mobileBrand: {
            isActive: true,
            ...(brand ? { name: { equals: brand, mode: "insensitive" } } : {}),
          },
          ...(q
            ? {
                OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { modelCode: { contains: q, mode: "insensitive" } },
                  { mobileBrand: { name: { contains: q, mode: "insensitive" } } },
                ],
              }
            : {}),
        },
        include: {
          mobileBrand: { select: { id: true, name: true, slug: true, logoUrl: true } },
          _count: { select: { products: true } },
        },
        orderBy: [{ mobileBrand: { name: "asc" } }, { name: "asc" }],
        take: 150,
      }),
      prisma.brand.findMany({
        where: { isActive: true },
        select: { name: true, slug: true, logoUrl: true },
      }),
    ]);

    const spareLogoBySlug = new Map(
      spareBrands.map((b) => [b.slug.toLowerCase(), b.logoUrl])
    );
    const spareLogoByName = new Map(
      spareBrands.map((b) => [b.name.trim().toLowerCase(), b.logoUrl])
    );

    return NextResponse.json({
      models: models.map((m) => ({
        id: m.id,
        brand: m.mobileBrand.name,
        brandLogoUrl:
          m.mobileBrand.logoUrl ??
          spareLogoBySlug.get(m.mobileBrand.slug.toLowerCase()) ??
          spareLogoByName.get(m.mobileBrand.name.trim().toLowerCase()) ??
          null,
        model: m.name,
        modelCode: m.modelCode ?? null,
        partsAvailable: m._count.products,
      })),
    });
  } catch (error) {
    console.error("Mobile models API error:", error);
    return NextResponse.json(
      { error: "Failed to load mobile models." },
      { status: 500 }
    );
  }
}
