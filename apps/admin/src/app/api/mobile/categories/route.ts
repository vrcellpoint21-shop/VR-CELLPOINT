import { NextResponse } from "next/server";
import type { CustomerType } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { verifyCustomerToken } from "@/shared/security/auth-security";
import { resolveAbsoluteMediaUrl } from "@/shared/utils/media-url";

interface CategoryNode {
  id: string;
  name: string;
  imageUrl: string | null;
  bannerUrl?: string | null;
  isCategoryNode: boolean;
  children?: CategoryNode[];
}

interface CategoryExtraRow {
  id: string;
  bannerUrl: string | null;
  showInB2C: boolean;
  showInB2B: boolean;
}

export async function GET(request: Request) {
  try {
    let customerType: CustomerType | null = null;
    const authHeader = request.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7)
      : null;

    if (bearerToken) {
      const verified = await verifyCustomerToken(bearerToken, "access");
      if (verified) {
        const customer = await prisma.customer.findUnique({
          where: { id: verified.sub },
          select: { customerType: true },
        });
        customerType = customer?.customerType ?? null;
      }
    }

    const [
      allCategories,
      allSubcategories,
      brands,
      mobileBrands,
      mobileModels,
      extraRows,
    ] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          parentId: true,
          imageUrl: true,
          _count: { select: { products: true } },
        },
      }),
      prisma.subcategory.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          categoryId: true,
          name: true,
          imageUrl: true,
        },
      }),
      prisma.brand.findMany({
        where: { isActive: true },
        orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          brandType: true,
          logoUrl: true,
        },
      }),
      prisma.mobileBrand.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          logoUrl: true,
        },
      }),
      prisma.mobileModel.findMany({
        where: { isActive: true, mobileBrand: { isActive: true } },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          mobileBrandId: true,
          mobileBrand: { select: { name: true } },
        },
      }),
      prisma
        .$queryRawUnsafe<CategoryExtraRow[]>(
          `SELECT id, "bannerUrl", COALESCE("showInB2C", true) AS "showInB2C", COALESCE("showInB2B", true) AS "showInB2B" FROM "Category"`
        )
        .catch(() => [] as CategoryExtraRow[]),
    ]);

    const extraById = new Map(extraRows.map((r) => [r.id, r]));
    const isB2B = customerType === "APPROVED_B2B";
    const visibleCategories = allCategories.filter((cat) => {
      const meta = extraById.get(cat.id);
      if (!meta) return true;
      return isB2B ? meta.showInB2B : meta.showInB2C;
    });

    const childrenByParent = new Map<string, typeof visibleCategories>();
    for (const cat of visibleCategories) {
      if (!cat.parentId) continue;
      const list = childrenByParent.get(cat.parentId) ?? [];
      list.push(cat);
      childrenByParent.set(cat.parentId, list);
    }

    const legacySubsByCat = new Map<string, typeof allSubcategories>();
    for (const sub of allSubcategories) {
      const list = legacySubsByCat.get(sub.categoryId) ?? [];
      list.push(sub);
      legacySubsByCat.set(sub.categoryId, list);
    }

    const buildDescendants = (
      parentId: string,
      visited: Set<string>
    ): CategoryNode[] => {
      const directChildren = childrenByParent.get(parentId) ?? [];
      const legacySubs = legacySubsByCat.get(parentId) ?? [];
      const seenNames = new Set<string>();
      const out: CategoryNode[] = [];

      for (const child of directChildren) {
        if (visited.has(child.id)) continue;
        visited.add(child.id);
        const key = child.name.trim().toLowerCase();
        seenNames.add(key);
        const nested = buildDescendants(child.id, visited);
        const meta = extraById.get(child.id);
        out.push({
          id: child.id,
          name: child.name,
          imageUrl: resolveAbsoluteMediaUrl(child.imageUrl, request.url),
          bannerUrl: resolveAbsoluteMediaUrl(meta?.bannerUrl, request.url),
          isCategoryNode: true,
          ...(nested.length > 0 ? { children: nested } : {}),
        });
      }

      for (const sub of legacySubs) {
        const key = sub.name.trim().toLowerCase();
        if (seenNames.has(key)) continue;
        seenNames.add(key);
        out.push({
          id: sub.id,
          name: sub.name,
          imageUrl: resolveAbsoluteMediaUrl(sub.imageUrl, request.url),
          isCategoryNode: false,
        });
      }

      return out;
    };

    const roots = visibleCategories.filter((c) => !c.parentId);

    return NextResponse.json({
      categories: roots.map((cat) => {
        const meta = extraById.get(cat.id);
        return {
          id: cat.id,
          name: cat.name,
          imageUrl: resolveAbsoluteMediaUrl(cat.imageUrl, request.url),
          bannerUrl: resolveAbsoluteMediaUrl(meta?.bannerUrl, request.url),
          productCount: cat._count.products,
          subcategories: buildDescendants(cat.id, new Set([cat.id])),
        };
      }),
      brands: brands.map((b) => ({
        id: b.id,
        name: b.name,
        brandType: b.brandType,
        logoUrl: resolveAbsoluteMediaUrl(b.logoUrl, request.url),
      })),
      mobileBrands: mobileBrands.map((mb) => ({
        id: mb.id,
        name: mb.name,
        logoUrl: resolveAbsoluteMediaUrl(mb.logoUrl, request.url),
      })),
      mobileModels: mobileModels.map((mm) => ({
        id: mm.id,
        name: mm.name,
        mobileBrandId: mm.mobileBrandId,
        mobileBrandName: mm.mobileBrand.name,
      })),
    });
  } catch (error) {
    console.error("Mobile categories API error:", error);
    return NextResponse.json(
      { error: "Failed to load categories." },
      { status: 500 }
    );
  }
}
