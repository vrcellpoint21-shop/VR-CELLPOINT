"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { formatINR } from "@/features/catalog/services/pricing";

interface ReportsPayload {
  range: "7d" | "30d" | "90d" | "all";
  summary: {
    totalCustomers: number;
    b2cCount: number;
    b2bApprovedCount: number;
    b2bPendingCount: number;
    totalOrders: number;
    paidOrders: number;
    totalRevenue: number;
    b2bRevenue: number;
    b2cRevenue: number;
    totalTax: number;
    totalDiscount: number;
    totalShipping: number;
    avgOrderValue: number;
    lowStockCount: number;
    outOfStockCount: number;
    totalInventoryUnits: number;
    inventoryValue: number;
  };
  salesReport: {
    topProducts: Array<{
      productId: string;
      name: string;
      unitsSold: number;
      orderCount: number;
      revenue: number;
    }>;
    dailySales: Array<{
      date: string;
      orders: number;
      revenue: number;
      b2bRevenue: number;
      b2cRevenue: number;
    }>;
  };
  orderReport: {
    statusBreakdown: Array<{
      status: string;
      count: number;
      amount: number;
    }>;
    recentOrders: Array<{
      id: string;
      orderNumber: string;
      customerName: string;
      customerCode: string;
      customerType: string;
      itemCount: number;
      totalAmount: number;
      status: string;
      paymentStatus: string;
      createdAt: string;
    }>;
  };
  b2bReport: {
    approvedCount: number;
    pendingCount: number;
    b2bOrderCount: number;
    b2bRevenue: number;
    avgB2BOrderValue: number;
    topBuyers: Array<{
      customerId: string;
      customerCode: string;
      businessName: string;
      ownerName: string;
      orderCount: number;
      totalSpend: number;
    }>;
  };
  inventoryReport: {
    items: Array<{
      productId: string;
      name: string;
      brandName: string;
      categoryName: string;
      quantity: number;
      reservedQty: number;
      availableQty: number;
      lowStockThreshold: number;
      status: string;
      stockValue: number;
    }>;
  };
  gstPaymentsReport: {
    totalTax: number;
    totalDiscount: number;
    totalShipping: number;
    totalGrossSales: number;
    totalNetSales: number;
    paymentStatusBreakdown: Array<{
      status: string;
      count: number;
      amount: number;
    }>;
    paymentMethodBreakdown: Array<{
      method: string;
      count: number;
      amount: number;
    }>;
  };
  error?: string;
}

const REPORT_CATEGORIES = [
  "Sales",
  "Order",
  "B2B",
  "Inventory",
  "GST & Payments",
] as const;

type ReportCategory = (typeof REPORT_CATEGORIES)[number];

export function ReportsView() {
  const [data, setData] = useState<ReportsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<"7d" | "30d" | "90d" | "all">("30d");
  const [category, setCategory] = useState<ReportCategory>("Sales");
  const [exportState, setExportState] = useState<
    "idle" | "processing" | "completed"
  >("idle");

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/reports?range=${dateRange}`)
      .then((res) => res.json() as Promise<ReportsPayload>)
      .then((json) => {
        if (cancelled) return;
        if (json.error) {
          setErrorMsg(json.error);
          setData(null);
        } else {
          setErrorMsg(null);
          setData(json);
        }
      })
      .catch(() => {
        if (!cancelled) setErrorMsg("Unable to load reports.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [dateRange]);

  const summary = data?.summary;

  const hasCategoryData = (() => {
    if (!data) return false;
    if (category === "Sales") {
      return (
        data.salesReport.topProducts.length > 0 ||
        data.salesReport.dailySales.length > 0
      );
    }
    if (category === "Order") {
      return data.orderReport.recentOrders.length > 0;
    }
    if (category === "B2B") {
      return (
        data.b2bReport.topBuyers.length > 0 ||
        data.b2bReport.approvedCount > 0 ||
        data.b2bReport.pendingCount > 0
      );
    }
    if (category === "Inventory") {
      return data.inventoryReport.items.length > 0;
    }
    return (
      data.gstPaymentsReport.paymentStatusBreakdown.length > 0 ||
      data.summary.totalOrders > 0
    );
  })();

  const handleDownloadCsv = () => {
    if (!data) return;
    setExportState("processing");
    const lines: string[][] = [
      ["VR Mall Report", category],
      ["Date Range", dateRange],
      ["Total Revenue", String(summary?.totalRevenue ?? 0)],
      ["B2B Wholesale Revenue", String(summary?.b2bRevenue ?? 0)],
      ["B2C Retail Revenue", String(summary?.b2cRevenue ?? 0)],
      ["Total Orders", String(summary?.totalOrders ?? 0)],
      ["Total Customers", String(summary?.totalCustomers ?? 0)],
      [],
    ];

    if (category === "Sales") {
      lines.push(["Top Products", "Product ID", "Units Sold", "Orders", "Revenue"]);
      for (const p of data.salesReport.topProducts) {
        lines.push([
          p.name,
          p.productId,
          String(p.unitsSold),
          String(p.orderCount),
          String(p.revenue),
        ]);
      }
      lines.push([]);
      lines.push(["Date", "Orders", "B2C Revenue", "B2B Revenue", "Total Revenue"]);
      for (const d of data.salesReport.dailySales) {
        lines.push([
          d.date,
          String(d.orders),
          String(d.b2cRevenue),
          String(d.b2bRevenue),
          String(d.revenue),
        ]);
      }
    } else if (category === "Order") {
      lines.push([
        "Order #",
        "Customer",
        "Customer ID",
        "Type",
        "Items",
        "Status",
        "Payment",
        "Amount",
        "Date",
      ]);
      for (const o of data.orderReport.recentOrders) {
        lines.push([
          o.orderNumber,
          o.customerName,
          o.customerCode,
          o.customerType,
          String(o.itemCount),
          o.status,
          o.paymentStatus,
          String(o.totalAmount),
          o.createdAt,
        ]);
      }
    } else if (category === "B2B") {
      lines.push(["Customer ID", "Business Name", "Owner", "Orders", "Total Spend"]);
      for (const b of data.b2bReport.topBuyers) {
        lines.push([
          b.customerCode,
          b.businessName,
          b.ownerName,
          String(b.orderCount),
          String(b.totalSpend),
        ]);
      }
    } else if (category === "Inventory") {
      lines.push([
        "Product ID",
        "Product",
        "Brand",
        "Category",
        "On Hand",
        "Reserved",
        "Available",
        "Threshold",
        "Status",
        "Stock Value",
      ]);
      for (const i of data.inventoryReport.items) {
        lines.push([
          i.productId,
          i.name,
          i.brandName,
          i.categoryName,
          String(i.quantity),
          String(i.reservedQty),
          String(i.availableQty),
          String(i.lowStockThreshold),
          i.status,
          String(i.stockValue),
        ]);
      }
    } else {
      lines.push(["Payment Status", "Count", "Amount"]);
      for (const s of data.gstPaymentsReport.paymentStatusBreakdown) {
        lines.push([s.status, String(s.count), String(s.amount)]);
      }
      lines.push([]);
      lines.push(["Payment Method", "Count", "Amount"]);
      for (const m of data.gstPaymentsReport.paymentMethodBreakdown) {
        lines.push([m.method, String(m.count), String(m.amount)]);
      }
    }

    const csv = lines
      .map((row) => row.map((v) => `"${v.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vrmall-report-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${dateRange}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setExportState("completed");
  };

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Reports
            </h1>
            <p className="text-sm text-on-surface-variant">
              Real-time analytics across Sales, Orders, B2B, Inventory, and GST &amp; Payments.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={dateRange}
              onChange={(e) => {
                setExportState("idle");
                setDateRange(e.target.value as "7d" | "30d" | "90d" | "all");
              }}
              aria-label="Report date range"
              className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs font-semibold text-on-surface"
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="all">All Time</option>
            </select>
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={loading || exportState === "processing" || !hasCategoryData}
              className="rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-50"
            >
              {exportState === "processing" ? "Exporting..." : "Download CSV"}
            </button>
          </div>
        </div>

        {errorMsg ? (
          <div className="rounded-lg border border-error bg-error-container px-4 py-3 text-xs font-semibold text-on-error-container">
            {errorMsg}
          </div>
        ) : null}

        {exportState === "completed" && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
            Report export completed ({category} · {dateRange}).
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {REPORT_CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setExportState("idle");
                setCategory(item);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                category === item
                  ? "bg-primary text-on-primary"
                  : "border border-outline-variant bg-surface text-on-surface-variant hover:border-primary"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs text-on-surface-variant">Total Revenue</p>
            <p className="mt-1 font-display text-2xl font-bold text-primary tabular-nums">
              {loading ? "—" : formatINR(summary?.totalRevenue ?? 0)}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs text-on-surface-variant">B2B Wholesale Revenue</p>
            <p className="mt-1 font-display text-2xl font-bold text-on-surface tabular-nums">
              {loading ? "—" : formatINR(summary?.b2bRevenue ?? 0)}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs text-on-surface-variant">B2C Retail Revenue</p>
            <p className="mt-1 font-display text-2xl font-bold text-on-surface tabular-nums">
              {loading ? "—" : formatINR(summary?.b2cRevenue ?? 0)}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs text-on-surface-variant">Total Orders</p>
            <p className="mt-1 font-display text-2xl font-bold text-on-surface tabular-nums">
              {loading ? "—" : summary?.totalOrders ?? 0}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border border-outline-variant bg-surface p-8 text-center text-xs text-on-surface-variant">
            Loading {category} report...
          </div>
        ) : category === "Sales" ? (
          <div className="flex flex-col gap-6">
            <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-on-surface">
                  Top Selling Products
                </h2>
                <span className="text-xs text-on-surface-variant">
                  Avg Order Value: {formatINR(summary?.avgOrderValue ?? 0)}
                </span>
              </div>
              {!data || data.salesReport.topProducts.length === 0 ? (
                <p className="text-xs text-on-surface-variant">
                  No paid product sales recorded for this period.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="border-b border-outline-variant text-on-surface-variant">
                      <tr>
                        <th className="py-2 pr-4">Product ID</th>
                        <th className="py-2 pr-4">Product</th>
                        <th className="py-2 pr-4">Units Sold</th>
                        <th className="py-2 pr-4">Orders</th>
                        <th className="py-2 text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {data.salesReport.topProducts.map((p) => (
                        <tr key={p.productId}>
                          <td className="py-2 pr-4 font-mono font-semibold text-primary">
                            {p.productId}
                          </td>
                          <td className="py-2 pr-4 font-medium text-on-surface">
                            {p.name}
                          </td>
                          <td className="py-2 pr-4 tabular-nums">{p.unitsSold}</td>
                          <td className="py-2 pr-4 tabular-nums">{p.orderCount}</td>
                          <td className="py-2 text-right font-semibold tabular-nums">
                            {formatINR(p.revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
              <h2 className="mb-3 font-display text-base font-bold text-on-surface">
                Daily Sales Breakdown
              </h2>
              {!data || data.salesReport.dailySales.length === 0 ? (
                <p className="text-xs text-on-surface-variant">
                  No daily sales data available for this period.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="border-b border-outline-variant text-on-surface-variant">
                      <tr>
                        <th className="py-2 pr-4">Date</th>
                        <th className="py-2 pr-4">Orders</th>
                        <th className="py-2 pr-4">B2C Revenue</th>
                        <th className="py-2 pr-4">B2B Revenue</th>
                        <th className="py-2 text-right">Total Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {data.salesReport.dailySales.map((d) => (
                        <tr key={d.date}>
                          <td className="py-2 pr-4 font-mono">{d.date}</td>
                          <td className="py-2 pr-4 tabular-nums">{d.orders}</td>
                          <td className="py-2 pr-4 tabular-nums">
                            {formatINR(d.b2cRevenue)}
                          </td>
                          <td className="py-2 pr-4 tabular-nums">
                            {formatINR(d.b2bRevenue)}
                          </td>
                          <td className="py-2 text-right font-semibold tabular-nums">
                            {formatINR(d.revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        ) : category === "Order" ? (
          <div className="flex flex-col gap-6">
            {data && data.orderReport.statusBreakdown.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {data.orderReport.statusBreakdown.map((s) => (
                  <div
                    key={s.status}
                    className="rounded-xl border border-outline-variant bg-surface p-3.5 shadow-sm"
                  >
                    <p className="text-[11px] font-semibold text-on-surface-variant">
                      {s.status}
                    </p>
                    <p className="mt-1 font-display text-lg font-bold text-on-surface tabular-nums">
                      {s.count}
                    </p>
                    <p className="text-[11px] text-on-surface-variant tabular-nums">
                      {formatINR(s.amount)}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}

            <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
              <h2 className="mb-3 font-display text-base font-bold text-on-surface">
                Orders Report
              </h2>
              {!data || data.orderReport.recentOrders.length === 0 ? (
                <p className="text-xs text-on-surface-variant">
                  No orders found for this period.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="border-b border-outline-variant text-on-surface-variant">
                      <tr>
                        <th className="py-2 pr-4">Order #</th>
                        <th className="py-2 pr-4">Customer</th>
                        <th className="py-2 pr-4">Channel</th>
                        <th className="py-2 pr-4">Items</th>
                        <th className="py-2 pr-4">Order Status</th>
                        <th className="py-2 pr-4">Payment</th>
                        <th className="py-2 pr-4 text-right">Amount</th>
                        <th className="py-2 text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {data.orderReport.recentOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-2 pr-4 font-mono font-semibold text-primary">
                            {o.orderNumber}
                          </td>
                          <td className="py-2 pr-4">
                            <span className="font-medium text-on-surface">
                              {o.customerName}
                            </span>
                            <span className="ml-1.5 text-[11px] text-on-surface-variant">
                              ({o.customerCode})
                            </span>
                          </td>
                          <td className="py-2 pr-4">
                            {o.customerType === "APPROVED_B2B" ? "B2B" : "B2C"}
                          </td>
                          <td className="py-2 pr-4 tabular-nums">{o.itemCount}</td>
                          <td className="py-2 pr-4 font-semibold">{o.status}</td>
                          <td className="py-2 pr-4">{o.paymentStatus}</td>
                          <td className="py-2 pr-4 text-right font-semibold tabular-nums">
                            {formatINR(o.totalAmount)}
                          </td>
                          <td className="py-2 text-right text-on-surface-variant">
                            {new Date(o.createdAt).toLocaleDateString("en-IN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        ) : category === "B2B" ? (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
                <p className="text-xs text-on-surface-variant">Approved B2B Accounts</p>
                <p className="mt-1 font-display text-xl font-bold text-on-surface tabular-nums">
                  {data?.b2bReport.approvedCount ?? 0}
                </p>
              </div>
              <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
                <p className="text-xs text-on-surface-variant">Pending Applications</p>
                <p className="mt-1 font-display text-xl font-bold text-on-surface tabular-nums">
                  {data?.b2bReport.pendingCount ?? 0}
                </p>
              </div>
              <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
                <p className="text-xs text-on-surface-variant">B2B Orders</p>
                <p className="mt-1 font-display text-xl font-bold text-on-surface tabular-nums">
                  {data?.b2bReport.b2bOrderCount ?? 0}
                </p>
              </div>
              <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
                <p className="text-xs text-on-surface-variant">Avg B2B Order Value</p>
                <p className="mt-1 font-display text-xl font-bold text-primary tabular-nums">
                  {formatINR(data?.b2bReport.avgB2BOrderValue ?? 0)}
                </p>
              </div>
            </div>

            <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
              <h2 className="mb-3 font-display text-base font-bold text-on-surface">
                Top B2B Wholesale Buyers
              </h2>
              {!data || data.b2bReport.topBuyers.length === 0 ? (
                <p className="text-xs text-on-surface-variant">
                  No B2B orders recorded for this period.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="border-b border-outline-variant text-on-surface-variant">
                      <tr>
                        <th className="py-2 pr-4">Customer ID</th>
                        <th className="py-2 pr-4">Business Name</th>
                        <th className="py-2 pr-4">Owner</th>
                        <th className="py-2 pr-4">Orders</th>
                        <th className="py-2 text-right">Total Spend</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {data.b2bReport.topBuyers.map((b) => (
                        <tr key={b.customerId}>
                          <td className="py-2 pr-4 font-mono font-semibold text-primary">
                            {b.customerCode}
                          </td>
                          <td className="py-2 pr-4 font-medium text-on-surface">
                            {b.businessName}
                          </td>
                          <td className="py-2 pr-4">{b.ownerName}</td>
                          <td className="py-2 pr-4 tabular-nums">{b.orderCount}</td>
                          <td className="py-2 text-right font-semibold tabular-nums">
                            {formatINR(b.totalSpend)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        ) : category === "Inventory" ? (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
                <p className="text-xs text-on-surface-variant">Total Stock Units</p>
                <p className="mt-1 font-display text-xl font-bold text-on-surface tabular-nums">
                  {summary?.totalInventoryUnits ?? 0}
                </p>
              </div>
              <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
                <p className="text-xs text-on-surface-variant">Inventory Valuation</p>
                <p className="mt-1 font-display text-xl font-bold text-primary tabular-nums">
                  {formatINR(summary?.inventoryValue ?? 0)}
                </p>
              </div>
              <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
                <p className="text-xs text-on-surface-variant">Low Stock Products</p>
                <p className="mt-1 font-display text-xl font-bold text-amber-600 tabular-nums">
                  {summary?.lowStockCount ?? 0}
                </p>
              </div>
              <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
                <p className="text-xs text-on-surface-variant">Out of Stock Products</p>
                <p className="mt-1 font-display text-xl font-bold text-error tabular-nums">
                  {summary?.outOfStockCount ?? 0}
                </p>
              </div>
            </div>

            <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
              <h2 className="mb-3 font-display text-base font-bold text-on-surface">
                Inventory Stock Report
              </h2>
              {!data || data.inventoryReport.items.length === 0 ? (
                <p className="text-xs text-on-surface-variant">
                  No inventory records found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="border-b border-outline-variant text-on-surface-variant">
                      <tr>
                        <th className="py-2 pr-4">Product ID</th>
                        <th className="py-2 pr-4">Product</th>
                        <th className="py-2 pr-4">Brand / Category</th>
                        <th className="py-2 pr-4">On Hand</th>
                        <th className="py-2 pr-4">Reserved</th>
                        <th className="py-2 pr-4">Available</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2 text-right">Stock Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {data.inventoryReport.items.map((i) => (
                        <tr key={i.productId}>
                          <td className="py-2 pr-4 font-mono font-semibold text-primary">
                            {i.productId}
                          </td>
                          <td className="py-2 pr-4 font-medium text-on-surface">
                            {i.name}
                          </td>
                          <td className="py-2 pr-4 text-on-surface-variant">
                            {i.brandName} · {i.categoryName}
                          </td>
                          <td className="py-2 pr-4 tabular-nums">{i.quantity}</td>
                          <td className="py-2 pr-4 tabular-nums">{i.reservedQty}</td>
                          <td className="py-2 pr-4 font-semibold tabular-nums">
                            {i.availableQty}
                          </td>
                          <td className="py-2 pr-4">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                i.status === "Out of Stock"
                                  ? "bg-error-container text-on-error-container"
                                  : i.status === "Low Stock"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {i.status}
                            </span>
                          </td>
                          <td className="py-2 text-right font-semibold tabular-nums">
                            {formatINR(i.stockValue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
                <p className="text-xs text-on-surface-variant">Gross Sales (Paid)</p>
                <p className="mt-1 font-display text-xl font-bold text-primary tabular-nums">
                  {formatINR(data?.gstPaymentsReport.totalGrossSales ?? 0)}
                </p>
              </div>
              <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
                <p className="text-xs text-on-surface-variant">GST / Tax Collected</p>
                <p className="mt-1 font-display text-xl font-bold text-on-surface tabular-nums">
                  {formatINR(data?.gstPaymentsReport.totalTax ?? 0)}
                </p>
              </div>
              <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
                <p className="text-xs text-on-surface-variant">Discounts Given</p>
                <p className="mt-1 font-display text-xl font-bold text-on-surface tabular-nums">
                  {formatINR(data?.gstPaymentsReport.totalDiscount ?? 0)}
                </p>
              </div>
              <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
                <p className="text-xs text-on-surface-variant">Shipping Collected</p>
                <p className="mt-1 font-display text-xl font-bold text-on-surface tabular-nums">
                  {formatINR(data?.gstPaymentsReport.totalShipping ?? 0)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
                <h2 className="mb-3 font-display text-base font-bold text-on-surface">
                  Payment Status Breakdown
                </h2>
                {!data || data.gstPaymentsReport.paymentStatusBreakdown.length === 0 ? (
                  <p className="text-xs text-on-surface-variant">
                    No payment data for this period.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="border-b border-outline-variant text-on-surface-variant">
                        <tr>
                          <th className="py-2 pr-4">Status</th>
                          <th className="py-2 pr-4">Orders</th>
                          <th className="py-2 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-variant">
                        {data.gstPaymentsReport.paymentStatusBreakdown.map((s) => (
                          <tr key={s.status}>
                            <td className="py-2 pr-4 font-semibold">{s.status}</td>
                            <td className="py-2 pr-4 tabular-nums">{s.count}</td>
                            <td className="py-2 text-right font-semibold tabular-nums">
                              {formatINR(s.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
                <h2 className="mb-3 font-display text-base font-bold text-on-surface">
                  Payment Method Breakdown
                </h2>
                {!data || data.gstPaymentsReport.paymentMethodBreakdown.length === 0 ? (
                  <p className="text-xs text-on-surface-variant">
                    No payment method records for this period.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="border-b border-outline-variant text-on-surface-variant">
                        <tr>
                          <th className="py-2 pr-4">Method</th>
                          <th className="py-2 pr-4">Transactions</th>
                          <th className="py-2 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-variant">
                        {data.gstPaymentsReport.paymentMethodBreakdown.map((m) => (
                          <tr key={m.method}>
                            <td className="py-2 pr-4 font-semibold">{m.method}</td>
                            <td className="py-2 pr-4 tabular-nums">{m.count}</td>
                            <td className="py-2 text-right font-semibold tabular-nums">
                              {formatINR(m.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
