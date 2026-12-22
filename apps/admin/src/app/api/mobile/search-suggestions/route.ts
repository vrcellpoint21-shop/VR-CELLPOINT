import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { resolveAbsoluteMediaUrl } from "@/shared/utils/media-url";

export interface SearchSuggestionItem {
  id: string;
  type: "brand" | "category" | "model" | "product";
  text: string;
  subtitle: string;
  imageUrl?: string | null;
  productId?: string;
  categoryId?: string;
  brandName?: string;
  modelId?: string;
  modelName?: string;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() ?? "";

    if (!q) {
      return NextResponse.json({ suggestions: [] });
    }

    const tokens = q
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 4);

    const [mobileBrands, spareBrands, categories, models, products] =
      await Promise.all([
        prisma.mobileBrand.findMany({
          where: {
            isActive: true,
            name: { contains: q, mode: "insensitive" },
          },
          select: { id: true, name: true, logoUrl: true },
          orderBy: { name: "asc" },
          take: 4,
        }),
        prisma.brand.findMany({
          where: {
            isActive: true,
            name: { contains: q, mode: "insensitive" },
          },
          select: { id: true, name: true, logoUrl: true },
          orderBy: { name: "asc" },
          take: 4,
        }),
        prisma.category.findMany({
          where: {
            isActive: true,
            name: { contains: q, mode: "insensitive" },
          },
          select: { id: true, name: true, imageUrl: true, parentId: true },
          orderBy: { name: "asc" },
          take: 5,
        }),
        prisma.mobileModel.findMany({
          where: {
            isActive: true,
            mobileBrand: { isActive: true },
            AND: tokens.map((tok) => ({
              OR: [
                { name: { contains: tok, mode: "insensitive" } },
                { mobileBrand: { name: { contains: tok, mode: "insensitive" } } },
              ],
            })),
          },
          include: {
            mobileBrand: { select: { name: true, logoUrl: true } },
          },
          orderBy: { name: "asc" },
          take: 5,
        }),
        prisma.product.findMany({
          where: {
            isActive: true,
            brand: { isActive: true },
            category: { isActive: true },
            AND: tokens.map((tok) => ({
              OR: [
                { id: { contains: tok, mode: "insensitive" } },
                { name: { contains: tok, mode: "insensitive" } },
                { brand: { name: { contains: tok, mode: "insensitive" } } },
                { category: { name: { contains: tok, mode: "insensitive" } } },
                {
                  compatibility: {
                    some: {
                      mobileModel: {
                        OR: [
                          { name: { contains: tok, mode: "insensitive" } },
                          {
                            mobileBrand: {
                              name: { contains: tok, mode: "insensitive" },
                            },
                          },
                        ],
                      },
                    },
                  },
                },
              ],
            })),
          },
          select: {
            id: true,
            name: true,
            brand: { select: { name: true } },
            category: { select: { name: true } },
            images: {
              orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
              take: 1,
              select: { url: true },
            },
          },
          orderBy: { name: "asc" },
          take: 8,
        }),
      ]);

    const seen = new Set<string>();
    const suggestions: SearchSuggestionItem[] = [];

    const pushUnique = (item: SearchSuggestionItem) => {
      const key = `${item.type}:${item.text.trim().toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      suggestions.push(item);
    };

    for (const b of [...mobileBrands, ...spareBrands]) {
      pushUnique({
        id: `brand-${b.id}`,
        type: "brand",
        text: b.name,
        subtitle: "Brand",
        imageUrl: resolveAbsoluteMediaUrl(b.logoUrl, request.url),
        brandName: b.name,
      });
    }

    for (const c of categories) {
      pushUnique({
        id: `cat-${c.id}`,
        type: "category",
        text: c.name,
        subtitle: c.parentId ? "Subcategory" : "Category",
        imageUrl: resolveAbsoluteMediaUrl(c.imageUrl, request.url),
        categoryId: c.id,
      });
    }

    for (const m of models) {
      pushUnique({
        id: `model-${m.id}`,
        type: "model",
        text: `${m.mobileBrand.name} ${m.name}`,
        subtitle: "Mobile Model",
        imageUrl: resolveAbsoluteMediaUrl(m.mobileBrand.logoUrl, request.url),
        modelId: m.id,
        modelName: m.name,
        brandName: m.mobileBrand.name,
      });
    }

    // Prioritize exact Product ID / name matches first
    const qLower = q.toLowerCase();
    const sortedProducts = [...products].sort((a, b) => {
      const aExact =
        a.id.toLowerCase() === qLower || a.name.toLowerCase().startsWith(qLower)
          ? 0
          : 1;
      const bExact =
        b.id.toLowerCase() === qLower || b.name.toLowerCase().startsWith(qLower)
          ? 0
          : 1;
      return aExact - bExact;
    });

    for (const p of sortedProducts) {
      pushUnique({
        id: `prod-${p.id}`,
        type: "product",
        text: p.name,
        subtitle: `${p.brand.name} · ${p.category.name}`,
        imageUrl: resolveAbsoluteMediaUrl(p.images[0]?.url, request.url),
        productId: p.id,
      });
    }

    return NextResponse.json({
      suggestions: suggestions.slice(0, 14),
    });
  } catch (error) {
    console.error("Mobile search suggestions error:", error);
    return NextResponse.json(
      { error: "Failed to load search suggestions." },
      { status: 500 }
    );
  }
}
