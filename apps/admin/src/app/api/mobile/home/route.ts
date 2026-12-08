import { NextResponse } from "next/server";
import type { CustomerType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyCustomerToken } from "@/lib/auth-security";
import { filterWholesalePriceForCustomer } from "@/lib/catalog";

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

    const [banners, categories, mobileBrands, spareBrands, products, bannerPlacementSetting] =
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
          take: 24,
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
              where: { isPrimary: true },
              take: 1,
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
          take: 24,
        }),
        prisma.appSetting.findUnique({
          where: { key: "banner_placements" },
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

      return {
        id: p.id,
        name: p.name,
        sku: p.sku,
        brand: p.brand.name,
        category: p.category.name,
        compatibility: compatLabel,
        retailPrice: Number(p.retailPrice),
        ...(typeof wholesale === "number" ? { wholesalePrice: wholesale } : {}),
        mrp: p.mrp ? Number(p.mrp) : undefined,
        stockQty: p.inventory?.quantity ?? 0,
        imageUrl: p.images[0]?.url ?? undefined,
      };
    };

    const flaggedBestSellers = products.filter((p) => p.isBestSeller);
    const flaggedNewArrivals = products.filter((p) => p.isNewArrival);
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

    const mergedBrandsMap = new Map<
      string,
      { id: string; name: string; logoUrl: string | null }
    >();
    for (const mb of mobileBrands) {
      const resolvedLogo =
        mb.logoUrl ??
        spareLogoBySlug.get(mb.slug.toLowerCase()) ??
        spareLogoByName.get(mb.name.trim().toLowerCase()) ??
        null;
      mergedBrandsMap.set(mb.name.trim().toLowerCase(), {
        id: mb.id,
        name: mb.name,
        logoUrl: resolvedLogo,
      });
    }
    for (const sb of spareBrands) {
      const key = sb.name.trim().toLowerCase();
      if (!mergedBrandsMap.has(key) && sb.logoUrl) {
        mergedBrandsMap.set(key, {
          id: sb.id,
          name: sb.name,
          logoUrl: sb.logoUrl,
        });
      }
    }
    const mergedBrands = Array.from(mergedBrandsMap.values());

    return NextResponse.json({
      banners:
        banners.length > 0
          ? banners.map((b) => ({
              id: b.id,
              badge: b.badgeText ?? "VRShop1",
              title: b.title,
              subtitle: b.subtitle ?? "",
              imageUrl: b.imageUrl,
              placement: bannerPlacements[b.id] ?? "HERO_CAROUSEL",
              targetType: b.targetType,
              targetValue: b.targetValue,
              ctaLabel: "Browse Catalog",
            }))
          : [
              {
                id: "default-welcome",
                badge: "GENUINE SPARES",
                title: "Quality Mobile Spare Parts",
                subtitle: "OEM-grade displays, batteries & boards with fast dispatch",
                placement: "HERO_CAROUSEL",
                ctaLabel: "Browse Catalog",
              },
            ],
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        imageUrl: c.imageUrl,
        iconName: "smartphone",
        accentBg: "#DBEAFE",
      })),
      brands: mergedBrands,
      bestSellers,
      newArrivals,
      recentlyViewed: [],
      wishlistCount,
      cartCount,
    });
  } catch (error) {
    console.error("Mobile home API error:", error);
    return NextResponse.json(
      { error: "Unable to load mobile home feed." },
      { status: 500 }
    );
  }
}
