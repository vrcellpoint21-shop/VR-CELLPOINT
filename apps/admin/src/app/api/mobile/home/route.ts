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

    const [banners, categories, brands, products] = await Promise.all([
      prisma.banner.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        take: 5,
      }),
      prisma.category.findMany({
        where: { isActive: true, parentId: null },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        take: 8,
      }),
      prisma.mobileBrand.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        take: 12,
      }),
      prisma.product.findMany({
        where: { isActive: true },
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
    ]);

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

    const bestSellers = products.filter((p) => p.isBestSeller).map(mapProduct);
    const newArrivals = products.filter((p) => p.isNewArrival).map(mapProduct);

    return NextResponse.json({
      banners:
        banners.length > 0
          ? banners.map((b) => ({
              id: b.id,
              badge: b.badgeText ?? "VRShop1",
              title: b.title,
              subtitle: b.subtitle ?? "",
              imageUrl: b.imageUrl,
              ctaLabel: "Browse Catalog",
            }))
          : [
              {
                id: "default-welcome",
                badge: "GENUINE SPARES",
                title: "Quality Mobile Spare Parts",
                subtitle: "OEM-grade displays, batteries & boards with fast dispatch",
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
      brands: brands.map((b) => ({
        id: b.id,
        name: b.name,
      })),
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
