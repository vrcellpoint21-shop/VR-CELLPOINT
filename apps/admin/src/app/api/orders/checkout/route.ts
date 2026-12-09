import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { verifyCustomerToken } from "@/shared/security/auth-security";
import {
  checkoutRequestSchema,
  computeCheckoutTotals,
  generateOrderNumber,
  resolveServerUnitPrice,
} from "@/features/orders/services/checkout";

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7)
      : null;

    if (!bearerToken) {
      return NextResponse.json(
        { error: "Authentication required for checkout." },
        { status: 401 }
      );
    }

    const verified = await verifyCustomerToken(bearerToken, "access");
    if (!verified) {
      return NextResponse.json(
        { error: "Invalid or expired access token." },
        { status: 401 }
      );
    }

    const raw = await request.json();
    const parsed = checkoutRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid checkout payload." },
        { status: 400 }
      );
    }

    const input = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.findUnique({
        where: { id: verified.sub },
        select: { id: true, customerType: true, isActive: true },
      });

      if (!customer || !customer.isActive || customer.customerType === "SUSPENDED") {
        return { error: "Account is suspended or inactive.", status: 403 as const };
      }

      const productIds = input.items.map((i) => i.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds }, isActive: true },
        include: {
          inventory: true,
          customPrices: {
            where: { customerId: customer.id, isActive: true },
            take: 1,
          },
        },
      });

      const productMap = new Map(products.map((p) => [p.id, p]));
      let subtotal = 0;

      const resolvedItems: Array<{
        productId: string;
        inventoryId: string;
        productName: string;
        sku: string;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
        currentQty: number;
        reservedQty: number;
      }> = [];

      const mergedItemsMap = new Map<string, number>();
      for (const reqItem of input.items) {
        mergedItemsMap.set(
          reqItem.productId,
          (mergedItemsMap.get(reqItem.productId) ?? 0) + reqItem.quantity
        );
      }

      for (const [productId, quantity] of mergedItemsMap.entries()) {
        const product = productMap.get(productId);
        if (!product || !product.inventory) {
          return {
            error: `Product ${productId} is unavailable.`,
            status: 404 as const,
          };
        }

        if (
          customer.customerType === "APPROVED_B2B" &&
          quantity < product.minOrderQtyB2B
        ) {
          return {
            error: `Minimum B2B order quantity for ${product.name} is ${product.minOrderQtyB2B}.`,
            status: 400 as const,
          };
        }

        const available = product.inventory.quantity - product.inventory.reservedQty;
        if (quantity > available) {
          return {
            error: `Insufficient stock for ${product.name} (${available} available).`,
            status: 409 as const,
          };
        }

        const unitPrice = resolveServerUnitPrice({
          customerType: customer.customerType,
          retailPrice: Number(product.retailPrice),
          wholesalePrice: Number(product.wholesalePrice),
          customPrice: product.customPrices[0]
            ? Number(product.customPrices[0].customPrice)
            : null,
        });

        const totalPrice = Math.round(unitPrice * quantity * 100) / 100;
        subtotal += totalPrice;

        resolvedItems.push({
          productId: product.id,
          inventoryId: product.inventory.id,
          productName: product.name,
          sku: product.sku,
          quantity,
          unitPrice,
          totalPrice,
          currentQty: product.inventory.quantity,
          reservedQty: product.inventory.reservedQty,
        });
      }

      let discountAmount = 0;
      let appliedCouponCode: string | null = null;

      if (input.couponCode) {
        const coupon = await tx.coupon.findUnique({
          where: { code: input.couponCode.toUpperCase() },
        });
        const now = new Date();
        const withinWindow =
          (!coupon?.startsAt || coupon.startsAt <= now) &&
          (!coupon?.expiresAt || coupon.expiresAt >= now);
        const withinUsage =
          !coupon?.usageLimit || (coupon.usedCount ?? 0) < coupon.usageLimit;
        const audienceOk =
          !coupon?.applicableTo ||
          coupon.applicableTo === "ALL" ||
          (coupon.applicableTo === "B2B" &&
            customer.customerType === "APPROVED_B2B") ||
          (coupon.applicableTo === "B2C" &&
            customer.customerType !== "APPROVED_B2B");

        if (coupon && coupon.isActive && withinWindow && withinUsage && audienceOk) {
          const minOrder = coupon.minOrderAmount ? Number(coupon.minOrderAmount) : 0;
          if (subtotal >= minOrder) {
            const rawDiscount =
              coupon.discountType === "PERCENTAGE"
                ? (subtotal * Number(coupon.discountValue)) / 100
                : Number(coupon.discountValue);
            const maxCap = coupon.maxDiscountAmount
              ? Number(coupon.maxDiscountAmount)
              : rawDiscount;
            discountAmount = Math.min(rawDiscount, maxCap);
            appliedCouponCode = coupon.code;
            await tx.coupon.update({
              where: { id: coupon.id },
              data: { usedCount: { increment: 1 } },
            });
          }
        }
      }

      const totals = computeCheckoutTotals({
        subtotal,
        discountAmount,
      });

      const orderNumber = generateOrderNumber();

      const order = await tx.order.create({
        data: {
          orderNumber,
          customerId: customer.id,
          customerTypeSnapshot: customer.customerType,
          shippingAddress: input.shippingAddress,
          subtotal: totals.subtotal,
          discountAmount: totals.discountAmount,
          taxAmount: totals.taxAmount,
          shippingCharge: totals.shippingCharge,
          totalAmount: totals.totalAmount,
          couponCode: appliedCouponCode,
          status: "PENDING",
          paymentStatus: "INITIATED",
          items: {
            create: resolvedItems.map((item) => ({
              productId: item.productId,
              productNameSnapshot: item.productName,
              skuSnapshot: item.sku,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.totalPrice,
            })),
          },
          statusHistory: {
            create: {
              status: "PENDING",
              notes: "Order placed; awaiting payment verification.",
            },
          },
          payments: {
            create: {
              gateway: "CASHFREE",
              gatewayOrderId: `CF-${orderNumber}`,
              amount: totals.totalAmount,
              status: "INITIATED",
              paymentMethod: input.paymentMethod,
            },
          },
        },
      });

      for (const item of resolvedItems) {
        const updatedRows = await tx.$executeRaw`
          UPDATE "Inventory"
          SET "reservedQty" = "reservedQty" + ${item.quantity}, "updatedAt" = NOW()
          WHERE "id" = ${item.inventoryId}
            AND ("quantity" - "reservedQty") >= ${item.quantity}
        `;
        if (updatedRows === 0) {
          throw new Error(`INSUFFICIENT_STOCK:${item.productName}`);
        }
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            type: "RESERVATION",
            quantityDelta: -item.quantity,
            balanceAfter: item.currentQty - (item.reservedQty + item.quantity),
            referenceType: "ORDER",
            referenceId: order.id,
            notes: `Reserved for order ${orderNumber}`,
          },
        });
      }

      return { order, totals, status: 201 as const };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      {
        orderId: result.order.id,
        orderNumber: result.order.orderNumber,
        status: result.order.status,
        paymentStatus: result.order.paymentStatus,
        totals: result.totals,
      },
      { status: 201 }
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith("INSUFFICIENT_STOCK:")
    ) {
      const name = error.message.slice("INSUFFICIENT_STOCK:".length);
      return NextResponse.json(
        { error: `Insufficient stock for ${name}.` },
        { status: 409 }
      );
    }
    console.error("Checkout error:", error);
    return NextResponse.json(
      { error: "Unable to complete checkout." },
      { status: 500 }
    );
  }
}
