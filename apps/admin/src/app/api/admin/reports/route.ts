import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";

type ReportRange = "7d" | "30d" | "90d" | "all";

function getSinceDate(range: string | null): Date | undefined {
  const now = new Date();
  if (range === "7d") {
    return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  }
  if (range === "30d") {
    return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }
  if (range === "90d") {
    return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  }
  return undefined;
}

export async function GET(request: NextRequest) {
  try {
    const guard = await requireAdminSession("reports.read");
    if (!guard.ok) return guard.response;

    const rangeParam = request.nextUrl.searchParams.get("range");
    const range: ReportRange =
      rangeParam === "7d" || rangeParam === "90d" || rangeParam === "all"
        ? rangeParam
        : "30d";
    const since = getSinceDate(range);

    const [
      totalCustomers,
      b2cCount,
      b2bApprovedCount,
      b2bPendingCount,
      orders,
      inventoryItems,
    ] = await Promise.all([
      prisma.customer.count(),
      prisma.customer.count({ where: { customerType: "B2C" } }),
      prisma.customer.count({ where: { customerType: "APPROVED_B2B" } }),
      prisma.b2BApplication.count({
        where: { status: { in: ["PENDING", "UNDER_REVIEW", "ADDITIONAL_DOCUMENTS_REQUIRED"] } },
      }),
      prisma.order.findMany({
        where: since ? { createdAt: { gte: since } } : undefined,
        orderBy: { createdAt: "desc" },
        take: 1000,
        select: {
          id: true,
          orderNumber: true,
          customerId: true,
          customerTypeSnapshot: true,
          subtotal: true,
          discountAmount: true,
          taxAmount: true,
          shippingCharge: true,
          totalAmount: true,
          status: true,
          paymentStatus: true,
          createdAt: true,
          customer: {
            select: {
              id: true,
              fullName: true,
              mobileNumber: true,
              b2bApplication: {
                select: { businessName: true },
              },
            },
          },
          items: {
            select: {
              productId: true,
              productNameSnapshot: true,
              quantity: true,
              totalPrice: true,
            },
          },
          payments: {
            select: {
              gateway: true,
              paymentMethod: true,
              status: true,
              amount: true,
            },
          },
        },
      }),
      prisma.inventory.findMany({
        include: {
          product: {
            select: {
              id: true,
              name: true,
              retailPrice: true,
              wholesalePrice: true,
              brand: { select: { name: true } },
              category: { select: { name: true } },
            },
          },
        },
        orderBy: { quantity: "asc" },
        take: 250,
      }),
    ]);

    const paidOrders = orders.filter((o) => o.paymentStatus === "SUCCESS");
    const totalRevenue = paidOrders.reduce(
      (sum, o) => sum + Number(o.totalAmount),
      0
    );
    const b2bPaidOrders = paidOrders.filter(
      (o) => o.customerTypeSnapshot === "APPROVED_B2B"
    );
    const b2bRevenue = b2bPaidOrders.reduce(
      (sum, o) => sum + Number(o.totalAmount),
      0
    );
    const b2cRevenue = totalRevenue - b2bRevenue;

    const totalTax = paidOrders.reduce((sum, o) => sum + Number(o.taxAmount), 0);
    const totalDiscount = paidOrders.reduce(
      (sum, o) => sum + Number(o.discountAmount),
      0
    );
    const totalShipping = paidOrders.reduce(
      (sum, o) => sum + Number(o.shippingCharge),
      0
    );
    const avgOrderValue =
      paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;

    // Sales: Top products + Daily sales
    const productMap = new Map<
      string,
      {
        productId: string;
        name: string;
        unitsSold: number;
        revenue: number;
        orderIds: Set<string>;
      }
    >();
    const dailyMap = new Map<
      string,
      { date: string; orders: number; revenue: number; b2bRevenue: number; b2cRevenue: number }
    >();

    for (const order of orders) {
      const dateKey = order.createdAt.toISOString().slice(0, 10);
      const dayEntry = dailyMap.get(dateKey) ?? {
        date: dateKey,
        orders: 0,
        revenue: 0,
        b2bRevenue: 0,
        b2cRevenue: 0,
      };
      dayEntry.orders += 1;
      if (order.paymentStatus === "SUCCESS") {
        const amt = Number(order.totalAmount);
        dayEntry.revenue += amt;
        if (order.customerTypeSnapshot === "APPROVED_B2B") {
          dayEntry.b2bRevenue += amt;
        } else {
          dayEntry.b2cRevenue += amt;
        }
      }
      dailyMap.set(dateKey, dayEntry);

      if (order.paymentStatus === "SUCCESS") {
        for (const item of order.items) {
          const existing = productMap.get(item.productId) ?? {
            productId: item.productId,
            name: item.productNameSnapshot,
            unitsSold: 0,
            revenue: 0,
            orderIds: new Set<string>(),
          };
          existing.unitsSold += item.quantity;
          existing.revenue += Number(item.totalPrice);
          existing.orderIds.add(order.id);
          productMap.set(item.productId, existing);
        }
      }
    }

    const topProducts = Array.from(productMap.values())
      .map((p) => ({
        productId: p.productId,
        name: p.name,
        unitsSold: p.unitsSold,
        orderCount: p.orderIds.size,
        revenue: p.revenue,
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 20);

    const dailySales = Array.from(dailyMap.values()).sort((a, b) =>
      b.date.localeCompare(a.date)
    );

    // Order status breakdown
    const orderStatusMap = new Map<string, { status: string; count: number; amount: number }>();
    for (const order of orders) {
      const entry = orderStatusMap.get(order.status) ?? {
        status: order.status,
        count: 0,
        amount: 0,
      };
      entry.count += 1;
      entry.amount += Number(order.totalAmount);
      orderStatusMap.set(order.status, entry);
    }

    const recentOrders = orders.slice(0, 50).map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customer.fullName,
      customerCode: o.customer.mobileNumber || o.customer.id,
      customerType: o.customerTypeSnapshot,
      itemCount: o.items.reduce((s, i) => s + i.quantity, 0),
      totalAmount: Number(o.totalAmount),
      status: o.status,
      paymentStatus: o.paymentStatus,
      createdAt: o.createdAt.toISOString(),
    }));

    // B2B top buyers
    const b2bBuyerMap = new Map<
      string,
      {
        customerId: string;
        customerCode: string;
        businessName: string;
        ownerName: string;
        orderCount: number;
        totalSpend: number;
      }
    >();
    const allB2BOrders = orders.filter(
      (o) => o.customerTypeSnapshot === "APPROVED_B2B"
    );
    for (const o of allB2BOrders) {
      const existing = b2bBuyerMap.get(o.customerId) ?? {
        customerId: o.customerId,
        customerCode: o.customer.mobileNumber || o.customer.id,
        businessName:
          o.customer.b2bApplication?.businessName || o.customer.fullName,
        ownerName: o.customer.fullName,
        orderCount: 0,
        totalSpend: 0,
      };
      existing.orderCount += 1;
      if (o.paymentStatus === "SUCCESS") {
        existing.totalSpend += Number(o.totalAmount);
      }
      b2bBuyerMap.set(o.customerId, existing);
    }

    const topB2BBuyers = Array.from(b2bBuyerMap.values())
      .sort((a, b) => b.totalSpend - a.totalSpend)
      .slice(0, 20);

    // Inventory report
    const inventoryList = inventoryItems.map((inv) => {
      const availableQty = inv.quantity - inv.reservedQty;
      const status =
        availableQty <= 0
          ? "Out of Stock"
          : availableQty <= inv.lowStockThreshold
            ? "Low Stock"
            : "In Stock";
      const stockValue = Math.max(0, inv.quantity) * Number(inv.product.wholesalePrice);
      return {
        productId: inv.product.id,
        name: inv.product.name,
        brandName: inv.product.brand.name,
        categoryName: inv.product.category.name,
        quantity: inv.quantity,
        reservedQty: inv.reservedQty,
        availableQty,
        lowStockThreshold: inv.lowStockThreshold,
        status,
        stockValue,
      };
    });

    const lowStockCount = inventoryList.filter(
      (i) => i.status === "Low Stock"
    ).length;
    const outOfStockCount = inventoryList.filter(
      (i) => i.status === "Out of Stock"
    ).length;
    const totalInventoryUnits = inventoryList.reduce(
      (sum, i) => sum + Math.max(0, i.quantity),
      0
    );
    const inventoryValue = inventoryList.reduce(
      (sum, i) => sum + i.stockValue,
      0
    );

    // GST & Payments breakdown
    const paymentStatusMap = new Map<
      string,
      { status: string; count: number; amount: number }
    >();
    const paymentMethodMap = new Map<
      string,
      { method: string; count: number; amount: number }
    >();
    for (const order of orders) {
      const pEntry = paymentStatusMap.get(order.paymentStatus) ?? {
        status: order.paymentStatus,
        count: 0,
        amount: 0,
      };
      pEntry.count += 1;
      pEntry.amount += Number(order.totalAmount);
      paymentStatusMap.set(order.paymentStatus, pEntry);

      if (order.payments.length > 0) {
        for (const p of order.payments) {
          const methodKey = p.paymentMethod || p.gateway || "UNKNOWN";
          const mEntry = paymentMethodMap.get(methodKey) ?? {
            method: methodKey,
            count: 0,
            amount: 0,
          };
          mEntry.count += 1;
          mEntry.amount += Number(p.amount);
          paymentMethodMap.set(methodKey, mEntry);
        }
      } else {
        const mEntry = paymentMethodMap.get("UNPAID / PENDING") ?? {
          method: "UNPAID / PENDING",
          count: 0,
          amount: 0,
        };
        mEntry.count += 1;
        mEntry.amount += Number(order.totalAmount);
        paymentMethodMap.set("UNPAID / PENDING", mEntry);
      }
    }

    return NextResponse.json({
      range,
      summary: {
        totalCustomers,
        b2cCount,
        b2bApprovedCount,
        b2bPendingCount,
        totalOrders: orders.length,
        paidOrders: paidOrders.length,
        totalRevenue,
        b2bRevenue,
        b2cRevenue,
        totalTax,
        totalDiscount,
        totalShipping,
        avgOrderValue,
        lowStockCount,
        outOfStockCount,
        totalInventoryUnits,
        inventoryValue,
      },
      salesReport: {
        topProducts,
        dailySales,
      },
      orderReport: {
        statusBreakdown: Array.from(orderStatusMap.values()),
        recentOrders,
      },
      b2bReport: {
        approvedCount: b2bApprovedCount,
        pendingCount: b2bPendingCount,
        b2bOrderCount: allB2BOrders.length,
        b2bRevenue,
        avgB2BOrderValue:
          b2bPaidOrders.length > 0 ? b2bRevenue / b2bPaidOrders.length : 0,
        topBuyers: topB2BBuyers,
      },
      inventoryReport: {
        items: inventoryList,
      },
      gstPaymentsReport: {
        totalTax,
        totalDiscount,
        totalShipping,
        totalGrossSales: totalRevenue,
        totalNetSales: Math.max(0, totalRevenue - totalTax),
        paymentStatusBreakdown: Array.from(paymentStatusMap.values()),
        paymentMethodBreakdown: Array.from(paymentMethodMap.values()),
      },
    });
  } catch (error) {
    console.error("Failed to generate reports:", error);
    return NextResponse.json(
      { error: "Unable to load reports." },
      { status: 500 }
    );
  }
}
