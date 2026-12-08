import { NextResponse } from "next/server";
import type { CustomerType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyCustomerToken } from "@/lib/auth-security";
import { filterWholesalePriceForCustomer } from "@/lib/catalog";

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
    const brand = searchParams.get("brand")?.trim() ?? "";

    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { sku: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(category && category !== "All Parts"
          ? { category: { name: { equals: category, mode: "insensitive" } } }
          : {}),
        ...(brand
          ? { brand: { name: { equals: brand, mode: "insensitive" } } }
          : {}),
      },
      include: {
        brand: { select: { name: true } },
        category: { select: { name: true } },
        inventory: { select: { quantity: true, reservedQty: true } },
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
        },
      },
      orderBy: { createdAt: "desc" },
      take: 60,
    });

    return NextResponse.json({
      products: products.map((p) => {
        const wholesale = filterWholesalePriceForCustomer(
          Number(p.wholesalePrice),
          customerType
        );
        const available = p.inventory
          ? Math.max(0, p.inventory.quantity - p.inventory.reservedQty)
          : 0;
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
