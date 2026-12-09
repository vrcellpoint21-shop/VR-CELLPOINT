import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";

export interface SearchSuggestionItem {
  id: string;
  type: "brand" | "category" | "model" | "product";
  text: string;
  subtitle: string;
  productId?: string;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() ?? "";

    if (!q) {
      return NextResponse.json({ suggestions: [] });
    }

    const [mobileBrands, spareBrands, categories, models, products] =
      await Promise.all([
        prisma.mobileBrand.findMany({
          where: {
            isActive: true,
            name: { contains: q, mode: "insensitive" },
          },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
          take: 4,
        }),
        prisma.brand.findMany({
          where: {
            isActive: true,
            name: { contains: q, mode: "insensitive" },
          },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
          take: 4,
        }),
        prisma.category.findMany({
          where: {
            isActive: true,
            name: { contains: q, mode: "insensitive" },
          },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
          take: 4,
        }),
        prisma.mobileModel.findMany({
          where: {
            isActive: true,
            mobileBrand: { isActive: true },
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { modelCode: { contains: q, mode: "insensitive" } },
              { mobileBrand: { name: { contains: q, mode: "insensitive" } } },
            ],
          },
          include: {
            mobileBrand: { select: { name: true } },
          },
          orderBy: { name: "asc" },
          take: 5,
        }),
        prisma.product.findMany({
          where: {
            isActive: true,
            brand: { isActive: true },
            category: { isActive: true },
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { sku: { contains: q, mode: "insensitive" } },
              { brand: { name: { contains: q, mode: "insensitive" } } },
              { category: { name: { contains: q, mode: "insensitive" } } },
            ],
          },
          select: {
            id: true,
            name: true,
            brand: { select: { name: true } },
          },
          orderBy: { name: "asc" },
          take: 6,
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
      });
    }

    for (const c of categories) {
      pushUnique({
        id: `cat-${c.id}`,
        type: "category",
        text: c.name,
        subtitle: "Category",
      });
    }

    for (const m of models) {
      pushUnique({
        id: `model-${m.id}`,
        type: "model",
        text: `${m.mobileBrand.name} ${m.name}`,
        subtitle: "Model",
      });
    }

    for (const p of products) {
      pushUnique({
        id: `prod-${p.id}`,
        type: "product",
        text: p.name,
        subtitle: p.brand.name,
        productId: p.id,
      });
    }

    return NextResponse.json({
      suggestions: suggestions.slice(0, 12),
    });
  } catch (error) {
    console.error("Mobile search suggestions error:", error);
    return NextResponse.json(
      { error: "Failed to load search suggestions." },
      { status: 500 }
    );
  }
}
