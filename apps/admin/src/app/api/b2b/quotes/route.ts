import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyCustomerToken } from "@/shared/security/auth-security";
import { prisma } from "@/shared/db/prisma";

const quoteRequestSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(2),
        quantity: z.number().int().min(1),
      })
    )
    .min(1),
  notes: z.string().trim().max(500).optional(),
});

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const verified = await verifyCustomerToken(token, "access");
  if (!verified) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const logs = await prisma.auditLog.findMany({
    where: {
      actorType: "CUSTOMER",
      actorId: verified.sub,
      entityType: "B2B_BULK_QUOTE",
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({
    quotes: logs.map((log) => ({
      id: log.entityId,
      createdAt: log.createdAt,
      ...(typeof log.metadata === "object" && log.metadata !== null
        ? (log.metadata as Record<string, unknown>)
        : {}),
    })),
  });
}

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const verified = await verifyCustomerToken(token, "access");
    if (!verified) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const raw = await request.json();
    const parsed = quoteRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid quote request." },
        { status: 400 }
      );
    }

    const productIds = parsed.data.items.map((item) => item.productId.toUpperCase());
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      select: {
        id: true,
        name: true,
        retailPrice: true,
        wholesalePrice: true,
      },
    });
    const productById = new Map(
      products.map((product) => [product.id.toUpperCase(), product])
    );

    const enrichedItems = parsed.data.items.map((item) => {
      const product = productById.get(item.productId.toUpperCase());
      const unitPrice = product ? Number(product.wholesalePrice) : 0;
      const retailPrice = product ? Number(product.retailPrice) : 0;
      return {
        productId: product?.id ?? item.productId.toUpperCase(),
        productName: product?.name ?? item.productId.toUpperCase(),
        quantity: item.quantity,
        unitPrice,
        retailPrice,
        lineTotal: unitPrice * item.quantity,
      };
    });

    const estimatedTotal = enrichedItems.reduce(
      (sum, item) => sum + item.lineTotal,
      0
    );
    const quoteId = `QT-${Date.now().toString(36).toUpperCase()}`;

    await prisma.$transaction(async (tx) => {
      await tx.auditLog.create({
        data: {
          actorType: "CUSTOMER",
          actorId: verified.sub,
          action: "CREATE_BULK_QUOTE",
          entityType: "B2B_BULK_QUOTE",
          entityId: quoteId,
          metadata: {
            quoteId,
            items: enrichedItems,
            notes: parsed.data.notes ?? "",
            estimatedTotal,
            status: "PENDING_REVIEW",
          },
        },
      });

      await tx.notification.create({
        data: {
          customerId: verified.sub,
          type: "B2B_APPLICATION",
          title: `Bulk Quote ${quoteId} Received`,
          body: `Your bulk quote request for ${enrichedItems.length} product(s) has been queued for B2B pricing review.`,
          data: { quoteId, estimatedTotal },
        },
      });
    });

    return NextResponse.json(
      {
        quoteId,
        status: "PENDING_REVIEW",
        estimatedTotal,
        items: enrichedItems,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("B2B bulk quote API error:", error);
    return NextResponse.json(
      { error: "Unable to submit bulk quote request." },
      { status: 500 }
    );
  }
}
