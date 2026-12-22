import { NextResponse } from "next/server";
import type { CustomerType } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { verifyCustomerToken } from "@/shared/security/auth-security";
import { filterWholesalePriceForCustomer } from "@/features/catalog/services/catalog";
import { resolveAbsoluteMediaUrl } from "@/shared/utils/media-url";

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

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const category = searchParams.get("category")?.trim() ?? "";
    const categoryId = searchParams.get("categoryId")?.trim() ?? "";
    const brand = searchParams.get("brand")?.trim() ?? "";
    const brandsParam = searchParams.get("brands")?.trim() ?? "";
    const modelId = searchParams.get("modelId")?.trim() ?? "";
    const modelIdsParam = searchParams.get("modelIds")?.trim() ?? "";
    const modelName = searchParams.get("model")?.trim() ?? "";
    const quality = searchParams.get("quality")?.trim() ?? "";
    const qualitiesParam = searchParams.get("qualities")?.trim() ?? "";
    const productType = searchParams.get("productType")?.trim() ?? "";
    const productTypesParam = searchParams.get("productTypes")?.trim() ?? "";
    const frameType = searchParams.get("frameType")?.trim() ?? "";
    const filterCategoriesParam =
      searchParams.get("filterCategories")?.trim() ?? "";
    const inStockOnly = searchParams.get("inStock") === "true";
    const hasDiscountOnly = searchParams.get("hasDiscount") === "true";
    const isNewArrivalOnly = searchParams.get("isNewArrival") === "true";
    const isBestSellerOnly = searchParams.get("isBestSeller") === "true";
    const section = searchParams.get("section")?.trim() ?? "";
    const minPriceParam = searchParams.get("minPrice");
    const maxPriceParam = searchParams.get("maxPrice");
    const minPrice =
      minPriceParam && Number.isFinite(Number(minPriceParam))
        ? Number(minPriceParam)
        : null;
    const maxPrice =
      maxPriceParam && Number.isFinite(Number(maxPriceParam))
        ? Number(maxPriceParam)
        : null;
    const sortParam = searchParams.get("sort")?.trim() ?? "newest";
    const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(searchParams.get("limit") ?? "40", 10) || 40)
    );

    const selectedBrands = (
      brandsParam
        ? brandsParam.split(",")
        : brand && brand !== "All Brands"
        ? [brand]
        : []
    )
      .map((b) => b.trim())
      .filter((b) => b && b !== "All Brands");

    const selectedModelIds = (
      modelIdsParam ? modelIdsParam.split(",") : modelId ? [modelId] : []
    )
      .map((m) => m.trim())
      .filter(Boolean);

    const selectedQualities = (
      qualitiesParam
        ? qualitiesParam.split(",")
        : quality && quality !== "All"
        ? [quality]
        : []
    )
      .map((v) => v.trim())
      .filter((v) => v && v !== "All");

    const selectedProductTypes = (
      productTypesParam
        ? productTypesParam.split(",")
        : productType && productType !== "All"
        ? [productType]
        : []
    )
      .map((v) => v.trim())
      .filter((v) => v && v !== "All");

    const selectedFilterCategories = filterCategoriesParam
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);

    // Collect full descendant tree for categoryId so multi-level hierarchies work seamlessly
    let targetCategoryIds: string[] | null = null;
    if (categoryId) {
      const allCats = await prisma.category.findMany({
        where: { isActive: true },
        select: { id: true, parentId: true },
      });
      const childrenMap = new Map<string, string[]>();
      for (const c of allCats) {
        if (!c.parentId) continue;
        const list = childrenMap.get(c.parentId) ?? [];
        list.push(c.id);
        childrenMap.set(c.parentId, list);
      }
      const collected = new Set<string>([categoryId]);
      const queue = [categoryId];
      while (queue.length > 0) {
        const curr = queue.shift()!;
        for (const childId of childrenMap.get(curr) ?? []) {
          if (!collected.has(childId)) {
            collected.add(childId);
            queue.push(childId);
          }
        }
      }
      targetCategoryIds = Array.from(collected);
    }

    const priceField =
      customerType === "APPROVED_B2B" ? "wholesalePrice" : "retailPrice";

    const [products, subcategories] = await Promise.all([
      prisma.product.findMany({
        where: {
          isActive: true,
          brand: { isActive: true },
          category: { isActive: true },
          ...(q
            ? {
                AND: q
                  .split(/\s+/)
                  .map((t) => t.trim())
                  .filter(Boolean)
                  .slice(0, 5)
                  .map((tok) => ({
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
              }
            : {}),
          ...(targetCategoryIds
            ? {
                categoryId: { in: targetCategoryIds },
              }
            : category && category !== "All Parts"
            ? {
                OR: [
                  { category: { name: { equals: category, mode: "insensitive" } } },
                  {
                    category: {
                      parent: { name: { equals: category, mode: "insensitive" } },
                    },
                  },
                ],
              }
            : {}),
          ...(modelName && selectedModelIds.length === 0
            ? {
                OR: [
                  {
                    compatibility: {
                      some: {
                        mobileModel: {
                          name: { contains: modelName, mode: "insensitive" },
                        },
                      },
                    },
                  },
                  { name: { contains: modelName, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        include: {
          brand: { select: { name: true, brandType: true } },
          category: { select: { id: true, name: true, parentId: true } },
          inventory: { select: { quantity: true, reservedQty: true } },
          images: {
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            select: { url: true },
          },
          compatibility: {
            include: {
              mobileModel: {
                select: {
                  id: true,
                  name: true,
                  mobileBrand: { select: { name: true } },
                },
              },
            },
          },
        },
        orderBy:
          sortParam === "price_asc"
            ? { [priceField]: "asc" }
            : sortParam === "price_desc"
            ? { [priceField]: "desc" }
            : { createdAt: "desc" },
        take: 250,
      }),
      categoryId
        ? prisma.category.findMany({
            where: { isActive: true, parentId: categoryId },
            orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
            select: { id: true, name: true },
          })
        : Promise.resolve([]),
    ]);

    const baseMapped = products.map((p) => {
      const wholesale = filterWholesalePriceForCustomer(
        Number(p.wholesalePrice),
        customerType
      );
      const available = p.inventory
        ? Math.max(0, p.inventory.quantity - p.inventory.reservedQty)
        : 0;
      const specObj =
        p.specifications &&
        typeof p.specifications === "object" &&
        !Array.isArray(p.specifications)
          ? (p.specifications as Record<string, unknown>)
          : {};
      const readSpec = (keys: string[]): string => {
        for (const k of keys) {
          const v = specObj[k];
          if (typeof v === "string" && v.trim()) return v.trim();
        }
        return "";
      };
      const compatList = p.compatibility.map((c) => ({
        id: c.mobileModel.id,
        name: c.mobileModel.name,
        mobileBrandName: c.mobileModel.mobileBrand.name,
      }));
      return {
        id: p.id,
        name: p.name,
        description: p.description ?? "",
        brand: p.brand.name,
        brandType: p.brand.brandType,
        categoryId: p.category.id,
        category: p.category.name,
        compatibility:
          compatList.length > 0
            ? compatList.map((c) => `${c.mobileBrandName} ${c.name}`).join(", ")
            : p.brand.name,
        compatibleModelsMeta: compatList,
        retailPrice: Number(p.retailPrice),
        ...(typeof wholesale === "number" ? { wholesalePrice: wholesale } : {}),
        mrp: p.mrp ? Number(p.mrp) : undefined,
        stockQty: available,
        imageUrl: resolveAbsoluteMediaUrl(p.images[0]?.url, request.url) ?? undefined,
        imageUrls: p.images
          .map((img) => resolveAbsoluteMediaUrl(img.url, request.url))
          .filter((u): u is string => Boolean(u)),
        isBestSeller: p.isBestSeller,
        isNewArrival: p.isNewArrival,
        isBestDealToday:
          specObj.isBestDealToday === true || specObj.isBestDealToday === "true",
        isOfferOfTheDay:
          specObj.isOfferOfTheDay === true || specObj.isOfferOfTheDay === "true",
        badgeText:
          readSpec(["badgeText", "Badge"]) ||
          (p.isBestSeller ? "Bestseller" : p.isNewArrival ? "New" : ""),
        qualityGrade:
          readSpec(["qualityGrade", "Quality Grade", "Grade"]) ||
          p.brand.brandType,
        productType: readSpec(["productType"]),
        frameType:
          readSpec(["frameType", "Frame Type", "frame"]) ||
          (/\bwith\s+frame\b/i.test(`${p.name} ${p.category.name}`)
            ? "With Frame"
            : /\bwithout\s+frame\b/i.test(`${p.name} ${p.category.name}`)
            ? "Without Frame"
            : ""),
        warrantyText: readSpec(["warrantyText", "Warranty", "warranty"]),
        deliveryText: readSpec(["deliveryText", "Delivery", "delivery"]),
        offerText: readSpec(["offerText", "Offer", "offer"]),
        rating: readSpec(["rating", "Rating"]),
        reviewCount: readSpec(["reviewCount", "Reviews"]),
      };
    });

    const matchesBrandFilter = (
      item: (typeof baseMapped)[number],
      brandsList: string[]
    ) => {
      if (brandsList.length === 0) return true;
      return brandsList.some((bName) => {
        const lower = bName.toLowerCase();
        return (
          item.brand.toLowerCase() === lower ||
          item.name.toLowerCase().includes(lower) ||
          item.compatibleModelsMeta.some(
            (m) => m.mobileBrandName.toLowerCase() === lower
          )
        );
      });
    };

    const brandCounts = new Map<string, number>();
    for (const item of baseMapped) {
      const bNames = new Set<string>([item.brand]);
      for (const cm of item.compatibleModelsMeta) {
        bNames.add(cm.mobileBrandName);
      }
      for (const bn of bNames) {
        if (bn) brandCounts.set(bn, (brandCounts.get(bn) ?? 0) + 1);
      }
    }

    const brandScoped = baseMapped.filter((item) =>
      matchesBrandFilter(item, selectedBrands)
    );

    const categoryCounts = new Map<string, { id: string; name: string; count: number }>();
    const modelCounts = new Map<
      string,
      { id: string; name: string; mobileBrandName: string; count: number }
    >();
    const qualityCounts = new Map<string, number>();
    const productTypeCounts = new Map<string, number>();
    const frameTypeCounts = new Map<string, number>();
    let minFacetPrice: number | null = null;
    let maxFacetPrice: number | null = null;
    let inStockCount = 0;
    let discountedCount = 0;
    let newArrivalCount = 0;
    let bestSellerCount = 0;

    for (const item of brandScoped) {
      const existingCat = categoryCounts.get(item.categoryId);
      if (existingCat) existingCat.count += 1;
      else
        categoryCounts.set(item.categoryId, {
          id: item.categoryId,
          name: item.category,
          count: 1,
        });

      for (const cm of item.compatibleModelsMeta) {
        if (
          selectedBrands.length === 0 ||
          selectedBrands.some(
            (b) => b.toLowerCase() === cm.mobileBrandName.toLowerCase()
          )
        ) {
          const existingM = modelCounts.get(cm.id);
          if (existingM) existingM.count += 1;
          else modelCounts.set(cm.id, { ...cm, count: 1 });
        }
      }

      if (item.qualityGrade) {
        qualityCounts.set(
          item.qualityGrade,
          (qualityCounts.get(item.qualityGrade) ?? 0) + 1
        );
      }
      if (item.productType) {
        productTypeCounts.set(
          item.productType,
          (productTypeCounts.get(item.productType) ?? 0) + 1
        );
      }
      if (item.frameType) {
        frameTypeCounts.set(
          item.frameType,
          (frameTypeCounts.get(item.frameType) ?? 0) + 1
        );
      }

      const activePrice =
        customerType === "APPROVED_B2B" && typeof item.wholesalePrice === "number"
          ? item.wholesalePrice
          : item.retailPrice;
      if (minFacetPrice === null || activePrice < minFacetPrice) {
        minFacetPrice = activePrice;
      }
      if (maxFacetPrice === null || activePrice > maxFacetPrice) {
        maxFacetPrice = activePrice;
      }
      if (item.stockQty > 0) inStockCount += 1;
      if (item.mrp && item.mrp > activePrice) discountedCount += 1;
      if (item.isNewArrival) newArrivalCount += 1;
      if (item.isBestSeller) bestSellerCount += 1;
    }

    const mappedProducts = brandScoped
      .filter((item) => {
        if (
          selectedFilterCategories.length > 0 &&
          !selectedFilterCategories.includes(item.categoryId) &&
          !selectedFilterCategories.some(
            (fc) => fc.toLowerCase() === item.category.toLowerCase()
          )
        ) {
          return false;
        }
        if (
          selectedModelIds.length > 0 &&
          !item.compatibleModelsMeta.some((m) => selectedModelIds.includes(m.id))
        ) {
          return false;
        }
        if (
          selectedQualities.length > 0 &&
          !selectedQualities.some(
            (ql) => ql.toLowerCase() === item.qualityGrade.toLowerCase()
          )
        ) {
          return false;
        }
        if (
          selectedProductTypes.length > 0 &&
          !selectedProductTypes.some(
            (pt) => pt.toLowerCase() === item.productType.toLowerCase()
          )
        ) {
          return false;
        }
        if (
          frameType &&
          frameType !== "All" &&
          item.frameType.toLowerCase() !== frameType.toLowerCase()
        ) {
          return false;
        }
        const activePrice =
          customerType === "APPROVED_B2B" && typeof item.wholesalePrice === "number"
            ? item.wholesalePrice
            : item.retailPrice;
        if (minPrice !== null && activePrice < minPrice) return false;
        if (maxPrice !== null && activePrice > maxPrice) return false;
        if (inStockOnly && item.stockQty <= 0) return false;
        if (hasDiscountOnly && (!item.mrp || item.mrp <= activePrice)) {
          return false;
        }
        if (isNewArrivalOnly && !item.isNewArrival) return false;
        if (isBestSellerOnly && !item.isBestSeller) return false;
        if (section === "best_sellers" && !item.isBestSeller) return false;
        if (section === "new_arrivals" && !item.isNewArrival) return false;
        if (section === "best_deals_today" && !item.isBestDealToday) return false;
        if (section === "offer_of_the_day" && !item.isOfferOfTheDay) return false;
        return true;
      })
      .map((item) => {
        const { compatibleModelsMeta, ...rest } = item;
        void compatibleModelsMeta;
        return rest;
      });

    if (sortParam === "discount_desc") {
      mappedProducts.sort((a, b) => {
        const aPrice =
          customerType === "APPROVED_B2B" && typeof a.wholesalePrice === "number"
            ? a.wholesalePrice
            : a.retailPrice;
        const bPrice =
          customerType === "APPROVED_B2B" && typeof b.wholesalePrice === "number"
            ? b.wholesalePrice
            : b.retailPrice;
        const aDisc = a.mrp && a.mrp > aPrice ? (a.mrp - aPrice) / a.mrp : 0;
        const bDisc = b.mrp && b.mrp > bPrice ? (b.mrp - bPrice) / b.mrp : 0;
        return bDisc - aDisc;
      });
    }

    const totalCount = mappedProducts.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / limit));
    const startIdx = (page - 1) * limit;
    const pagedProducts = mappedProducts.slice(startIdx, startIdx + limit);

    return NextResponse.json({
      subcategories,
      totalCount,
      page,
      limit,
      totalPages,
      hasMore: page < totalPages,
      facets: {
        brands: Array.from(brandCounts.entries())
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
        categories: Array.from(categoryCounts.values()).sort(
          (a, b) => b.count - a.count || a.name.localeCompare(b.name)
        ),
        models: Array.from(modelCounts.values()).sort(
          (a, b) => b.count - a.count || a.name.localeCompare(b.name)
        ),
        qualities: Array.from(qualityCounts.entries())
          .map(([value, count]) => ({ value, count }))
          .sort((a, b) => b.count - a.count),
        productTypes: Array.from(productTypeCounts.entries())
          .map(([value, count]) => ({ value, count }))
          .sort((a, b) => b.count - a.count),
        frameTypes: Array.from(frameTypeCounts.entries())
          .map(([value, count]) => ({ value, count }))
          .sort((a, b) => b.count - a.count),
        priceRange: {
          min: minFacetPrice ?? 0,
          max: maxFacetPrice ?? 0,
        },
        inStockCount,
        discountedCount,
        newArrivalCount,
        bestSellerCount,
      },
      products: pagedProducts,
    });
  } catch (error) {
    console.error("Mobile products API error:", error);
    return NextResponse.json(
      { error: "Unable to load products." },
      { status: 500 }
    );
  }
}
