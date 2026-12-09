import { NextResponse } from "next/server";
import type { CustomerType } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { verifyCustomerToken } from "@/shared/security/auth-security";
import { filterWholesalePriceForCustomer } from "@/features/catalog/services/catalog";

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

    const [products, subcategories] = await Promise.all([
      prisma.product.findMany({
        where: {
          isActive: true,
          brand: { isActive: true },
          category: { isActive: true },
          ...(q
            ? {
                OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { sku: { contains: q, mode: "insensitive" } },
                ],
              }
            : {}),
          ...(categoryId
            ? {
                OR: [
                  { categoryId },
                  { category: { parentId: categoryId } },
                ],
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
          ...(brand
            ? { brand: { name: { equals: brand, mode: "insensitive" } } }
            : {}),
        },
        include: {
          brand: { select: { name: true } },
          category: { select: { id: true, name: true, parentId: true } },
          inventory: { select: { quantity: true, reservedQty: true } },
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
          },
        },
        orderBy: { createdAt: "desc" },
        take: 60,
      }),
      categoryId
        ? prisma.category.findMany({
            where: { isActive: true, parentId: categoryId },
            orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
            select: { id: true, name: true },
          })
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      subcategories,
      products: products.map((p) => {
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
        return {
          id: p.id,
          name: p.name,
          sku: p.sku,
          description: p.description ?? "",
          brand: p.brand.name,
          category: p.category.name,
          compatibility:
            p.compatibility.length > 0
              ? p.compatibility
                  .map(
                    (c) =>
                      `${c.mobileModel.mobileBrand.name} ${c.mobileModel.name}`
                  )
                  .join(", ")
              : p.brand.name,
          retailPrice: Number(p.retailPrice),
          ...(typeof wholesale === "number" ? { wholesalePrice: wholesale } : {}),
          mrp: p.mrp ? Number(p.mrp) : undefined,
          stockQty: available,
          imageUrl: p.images[0]?.url ?? undefined,
          imageUrls: p.images.map((img) => img.url),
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
      }),
    });
  } catch (error) {
    console.error("Mobile products API error:", error);
    return NextResponse.json(
      { error: "Unable to load products." },
      { status: 500 }
    );
  }
}
