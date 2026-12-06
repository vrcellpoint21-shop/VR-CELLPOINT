import { NextResponse } from "next/server";
import type { CustomerType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyCustomerToken } from "@/lib/auth-security";
import { filterWholesalePriceForCustomer } from "@/lib/catalog";

/**
 * GET /api/mobile/compatibility?q=<modelCode|modelName|IMEI>
 *
 * Returns the matched device and all compatible active products.
 * Auth is optional — unauthenticated callers receive only retail pricing.
 * IMEI lookup: extracts the TAC (first 8 digits) but currently maps it
 * through model name/code since we don't hold a TAC→model DB. The ?q=
 * param is matched against MobileModel.name and MobileModel.modelCode.
 */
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
    const rawQ = searchParams.get("q")?.trim() ?? "";

    if (!rawQ || rawQ.length < 2) {
      return NextResponse.json(
        { error: "Enter at least 2 characters for model code or IMEI." },
        { status: 400 }
      );
    }

    // For IMEI (15 digits), use the TAC (first 8) for a text search fallback.
    const q = /^\d{15}$/.test(rawQ) ? rawQ.slice(0, 8) : rawQ;

    // Find matching mobile models
    const models = await prisma.mobileModel.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { modelCode: { contains: q, mode: "insensitive" } },
        ],
      },
      include: {
        mobileBrand: { select: { name: true } },
      },
      take: 5, // cap: show best-matching device
    });

    if (models.length === 0) {
      return NextResponse.json({
        matched: false,
        query: rawQ,
        message:
          "No device found for this model code or IMEI. Try the full model name (e.g. SM-S918B, iPhone 15 Pro).",
        device: null,
        parts: [],
      });
    }

    // Use the first (closest) match as the canonical device
    const device = models[0];

    // Load all active products compatible with any of the matched models
    const compatibilities = await prisma.productCompatibility.findMany({
      where: {
        mobileModelId: { in: models.map((m) => m.id) },
        product: { isActive: true },
      },
      include: {
        product: {
          include: {
            brand: { select: { name: true } },
            category: { select: { name: true } },
            inventory: { select: { quantity: true, reservedQty: true } },
          },
        },
      },
    });

    // Deduplicate products (a product may be compatible with multiple matched models)
    const seen = new Set<string>();
    const parts = compatibilities
      .filter((c) => {
        if (seen.has(c.productId)) return false;
        seen.add(c.productId);
        return true;
      })
      .map((c) => {
        const p = c.product;
        const wholesale = filterWholesalePriceForCustomer(
          Number(p.wholesalePrice),
          customerType
        );
        const available = p.inventory
          ? Math.max(0, p.inventory.quantity - p.inventory.reservedQty)
          : 0;

        return {
          id: p.id,
          sku: p.sku,
          name: p.name,
          brand: p.brand.name,
          category: p.category.name,
          retailPrice: Number(p.retailPrice),
          ...(typeof wholesale === "number" ? { wholesalePrice: wholesale } : {}),
          mrp: p.mrp ? Number(p.mrp) : undefined,
          stockQty: available,
          // Warranty period inferred from category name heuristic;
          // a future `warrantyMonths` field on Product would replace this.
          warrantyMonths: p.category.name.toLowerCase().includes("display")
            ? 6
            : p.category.name.toLowerCase().includes("battery")
            ? 6
            : 3,
          grade: p.sku.includes("OEM") ? "OEM Grade" : "Compatible Grade",
        };
      });

    // Count of verified parts (those with stock available)
    const verifiedCount = parts.filter((p) => p.stockQty > 0).length;

    return NextResponse.json({
      matched: true,
      query: rawQ,
      device: {
        id: device.id,
        name: device.name,
        modelCode: device.modelCode ?? null,
        brand: device.mobileBrand.name,
        // Human-friendly label shown in the "Exact Fit Confirmed" banner
        label: device.modelCode
          ? `${device.mobileBrand.name} ${device.name} (${device.modelCode})`
          : `${device.mobileBrand.name} ${device.name}`,
        verifiedPartsCount: verifiedCount,
      },
      parts,
    });
  } catch (error) {
    console.error("Compatibility check API error:", error);
    return NextResponse.json(
      { error: "Unable to perform compatibility check." },
      { status: 500 }
    );
  }
}
