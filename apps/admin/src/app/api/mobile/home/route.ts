import { NextResponse } from "next/server";
import type { CustomerType } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { verifyCustomerToken } from "@/shared/security/auth-security";
import { filterWholesalePriceForCustomer } from "@/features/catalog/services/catalog";
import { DEFAULT_APP_SETTINGS } from "@/shared/config/settings";
import { resolveAbsoluteMediaUrl } from "@/shared/utils/media-url";

export async function GET(request: Request) {
  try {
    let customerType: CustomerType | null = null;
    let wishlistCount = 0;
    let cartCount = 0;

    const authHeader = request.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7)
      : null;

    if (bearerToken) {
      const verified = await verifyCustomerToken(bearerToken, "access");
      if (verified) {
        const customer = await prisma.customer.findUnique({
          where: { id: verified.sub },
          select: {
            customerType: true,
            _count: { select: { wishlistItems: true } },
            cart: { select: { items: { select: { quantity: true } } } },
          },
        });
        if (customer) {
          customerType = customer.customerType;
          wishlistCount = customer._count.wishlistItems;
          cartCount =
            customer.cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
        }
      }
    }

    const [banners, categories, mobileBrands, spareBrands, products, bannerPlacementSetting, platformConfigSetting, mobileBrandImageRows, spareBrandImageRows, homeTopBrandsSetting] =
      await Promise.all([
        prisma.banner.findMany({
          where: { isActive: true },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
          take: 20,
        }),
        prisma.category.findMany({
          where: { isActive: true, parentId: null },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          take: 24,
        }),
        prisma.mobileBrand.findMany({
          where: { isActive: true },
          orderBy: { name: "asc" },
        }),
        prisma.brand.findMany({
          where: { isActive: true },
          select: { id: true, name: true, slug: true, logoUrl: true },
          orderBy: { name: "asc" },
        }),
        prisma.product.findMany({
          where: {
            isActive: true,
            brand: { isActive: true },
            category: { isActive: true },
          },
          include: {
            brand: { select: { name: true } },
            category: { select: { name: true } },
            inventory: { select: { quantity: true } },
            images: {
              orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
              select: { url: true },
            },
            compatibility: {
              include: {
                mobileModel: {
                  include: { mobileBrand: { select: { name: true } } },
                },
              },
              take: 2,
            },
          },
          orderBy: { createdAt: "desc" },
          take: 100,
        }),
        prisma.appSetting.findUnique({
          where: { key: "banner_placements" },
          select: { value: true },
        }),
        prisma.appSetting.findUnique({
          where: { key: "platform_config" },
          select: { value: true },
        }),
        prisma
          .$queryRawUnsafe<Array<{ id: string; mobileImageUrl: string | null }>>(
            `SELECT id, "mobileImageUrl" FROM "MobileBrand"`
          )
          .catch(() => [] as Array<{ id: string; mobileImageUrl: string | null }>),
        prisma
          .$queryRawUnsafe<Array<{ id: string; mobileImageUrl: string | null }>>(
            `SELECT id, "mobileImageUrl" FROM "Brand"`
          )
          .catch(() => [] as Array<{ id: string; mobileImageUrl: string | null }>),
        prisma.appSetting.findUnique({
          where: { key: "home_top_brands" },
          select: { value: true },
        }),
      ]);

    const bannerPlacements =
      bannerPlacementSetting &&
      typeof bannerPlacementSetting.value === "object" &&
      bannerPlacementSetting.value !== null
        ? (bannerPlacementSetting.value as Record<string, string>)
        : {};

    const mapProduct = (p: (typeof products)[number]) => {
      const wholesale = filterWholesalePriceForCustomer(
        Number(p.wholesalePrice),
        customerType
      );
      const compatLabel =
        p.compatibility.length > 0
          ? p.compatibility
              .map((c) => `${c.mobileModel.mobileBrand.name} ${c.mobileModel.name}`)
              .join(", ")
          : p.brand.name;

      const spec =
        p.specifications &&
        typeof p.specifications === "object" &&
        !Array.isArray(p.specifications)
          ? (p.specifications as Record<string, unknown>)
          : {};
      const readSpec = (keys: string[]) => {
        for (const k of keys) {
          const val = spec[k];
          if (typeof val === "string" && val.trim()) return val.trim();
        }
        return undefined;
      };

      return {
        id: p.id,
        name: p.name,
        description: p.description ?? "",
        brand: p.brand.name,
        category: p.category.name,
        compatibility: compatLabel,
        retailPrice: Number(p.retailPrice),
        ...(typeof wholesale === "number" ? { wholesalePrice: wholesale } : {}),
        mrp: p.mrp ? Number(p.mrp) : undefined,
        stockQty: p.inventory?.quantity ?? 0,
        imageUrl: resolveAbsoluteMediaUrl(p.images[0]?.url, request.url) ?? undefined,
        imageUrls: p.images
          .map((img) => resolveAbsoluteMediaUrl(img.url, request.url))
          .filter((u): u is string => Boolean(u)),
        isBestSeller: p.isBestSeller,
        isNewArrival: p.isNewArrival,
        badgeText:
          readSpec(["badgeText", "Badge"]) ||
          (p.isBestSeller ? "Bestseller" : p.isNewArrival ? "New" : ""),
        qualityGrade: readSpec(["qualityGrade", "Quality Grade", "Grade"]),
        warrantyText: readSpec(["warrantyText", "Warranty", "warranty"]),
        deliveryText: readSpec(["deliveryText", "Delivery", "delivery"]),
        offerText: readSpec(["offerText", "Offer", "offer"]),
        rating: readSpec(["rating", "Rating"]),
        reviewCount: readSpec(["reviewCount", "Reviews"]),
      };
    };

    const isSpecFlagTrue = (p: (typeof products)[number], key: string) => {
      if (
        !p.specifications ||
        typeof p.specifications !== "object" ||
        Array.isArray(p.specifications)
      ) {
        return false;
      }
      const val = (p.specifications as Record<string, unknown>)[key];
      return val === true || val === "true";
    };

    const flaggedBestSellers = products.filter((p) => p.isBestSeller);
    const flaggedNewArrivals = products.filter((p) => p.isNewArrival);
    const bestDealsToday = products
      .filter((p) => isSpecFlagTrue(p, "isBestDealToday"))
      .slice(0, 12)
      .map(mapProduct);
    const offersOfTheDay = products
      .filter((p) => isSpecFlagTrue(p, "isOfferOfTheDay"))
      .slice(0, 12)
      .map(mapProduct);
    const bestSellers = (
      flaggedBestSellers.length > 0 ? flaggedBestSellers : products
    )
      .slice(0, 12)
      .map(mapProduct);
    const newArrivals = (
      flaggedNewArrivals.length > 0 ? flaggedNewArrivals : products
    )
      .slice(0, 12)
      .map(mapProduct);

    const spareLogoBySlug = new Map(
      spareBrands.map((b) => [b.slug.toLowerCase(), b.logoUrl])
    );
    const spareLogoByName = new Map(
      spareBrands.map((b) => [b.name.trim().toLowerCase(), b.logoUrl])
    );

    const spareMobileImageById = new Map(
      spareBrandImageRows.map((r) => [r.id, r.mobileImageUrl])
    );
    const spareMobileImageBySlug = new Map(
      spareBrands.map((b) => [b.slug.toLowerCase(), spareMobileImageById.get(b.id) ?? null])
    );
    const spareMobileImageByName = new Map(
      spareBrands.map((b) => [
        b.name.trim().toLowerCase(),
        spareMobileImageById.get(b.id) ?? null,
      ])
    );

    const mobileImageById = new Map(
      mobileBrandImageRows.map((r) => [r.id, r.mobileImageUrl])
    );
    const mergedBrandsMap = new Map<
      string,
      { id: string; name: string; logoUrl: string | null; mobileImageUrl: string | null }
    >();
    for (const mb of mobileBrands) {
      const resolvedLogo =
        mb.logoUrl ??
        spareLogoBySlug.get(mb.slug.toLowerCase()) ??
        spareLogoByName.get(mb.name.trim().toLowerCase()) ??
        null;
      const resolvedMobileImage =
        spareMobileImageBySlug.get(mb.slug.toLowerCase()) ??
        spareMobileImageByName.get(mb.name.trim().toLowerCase()) ??
        mobileImageById.get(mb.id) ??
        null;
      mergedBrandsMap.set(mb.name.trim().toLowerCase(), {
        id: mb.id,
        name: mb.name,
        logoUrl: resolvedLogo,
        mobileImageUrl: resolvedMobileImage,
      });
    }
    for (const sb of spareBrands) {
      const key = sb.name.trim().toLowerCase();
      if (!mergedBrandsMap.has(key)) {
        mergedBrandsMap.set(key, {
          id: sb.id,
          name: sb.name,
          logoUrl: sb.logoUrl,
          mobileImageUrl: spareMobileImageById.get(sb.id) ?? null,
        });
      }
    }

    const configuredHomeIds =
      homeTopBrandsSetting?.value &&
      typeof homeTopBrandsSetting.value === "object" &&
      "brandIds" in homeTopBrandsSetting.value &&
      Array.isArray((homeTopBrandsSetting.value as { brandIds?: unknown }).brandIds)
        ? (homeTopBrandsSetting.value as { brandIds: unknown[] }).brandIds.filter(
            (id): id is string => typeof id === "string"
          )
        : [];
    const spareBrandNameById = new Map(
      spareBrands.map((b) => [b.id, b.name.trim().toLowerCase()])
    );
    const homeOrderByKey = new Map<string, number>();
    configuredHomeIds.forEach((id, idx) => {
      const nameKey = spareBrandNameById.get(id);
      if (nameKey && !homeOrderByKey.has(nameKey)) {
        homeOrderByKey.set(nameKey, idx);
      }
    });

    const mergedBrands = Array.from(mergedBrandsMap.values()).sort((a, b) => {
      const aIdx = homeOrderByKey.get(a.name.trim().toLowerCase());
      const bIdx = homeOrderByKey.get(b.name.trim().toLowerCase());
      if (aIdx !== undefined && bIdx !== undefined) return aIdx - bIdx;
      if (aIdx !== undefined) return -1;
      if (bIdx !== undefined) return 1;
      return a.name.localeCompare(b.name);
    });

    return NextResponse.json({
      banners: banners.map((b) => ({
        id: b.id,
        badge: b.badgeText ?? "VR Mall",
        title: b.title,
        subtitle: b.subtitle ?? "",
        imageUrl: resolveAbsoluteMediaUrl(b.imageUrl, request.url),
        placement: bannerPlacements[b.id] ?? "HERO_CAROUSEL",
        targetType: b.targetType,
        targetValue: b.targetValue,
        ctaLabel: "Browse Catalog",
      })),
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        imageUrl: resolveAbsoluteMediaUrl(c.imageUrl, request.url),
        iconName: "smartphone",
        accentBg: "#DBEAFE",
      })),
      brands: mergedBrands.map((b) => ({
        ...b,
        logoUrl: resolveAbsoluteMediaUrl(b.logoUrl, request.url),
        mobileImageUrl: resolveAbsoluteMediaUrl(b.mobileImageUrl, request.url),
      })),
      bestDealsToday,
      offersOfTheDay,
      bestSellers,
      newArrivals,
      recentlyViewed: [],
      wishlistCount,
      cartCount,
      supportPhone:
        platformConfigSetting?.value &&
        typeof platformConfigSetting.value === "object" &&
        "supportPhone" in platformConfigSetting.value &&
        typeof (platformConfigSetting.value as { supportPhone?: unknown }).supportPhone === "string"
          ? (platformConfigSetting.value as { supportPhone: string }).supportPhone
          : DEFAULT_APP_SETTINGS.supportPhone,
    });
  } catch (error) {
    console.error("Mobile home API error:", error);
    return NextResponse.json(
      { error: "Unable to load mobile home feed." },
      { status: 500 }
    );
  }
}
