"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Download,
  Package,
  CreditCard,
  Clock,
  Plus,
  ShoppingBag,
  Store,
  Truck,
  Users,
} from "lucide-react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import {
  createEmptyDashboardData,
  filterRecentOrders,
  formatINR,
  type DashboardData,
  type RecentOrderRow,
} from "@/features/dashboard/services/dashboard";

const ORDER_STATUS_BADGE: Record<
  RecentOrderRow["status"],
  { label: string; className: string }
> = {
  PENDING: {
    label: "Pending",
    className: "bg-warning-container text-on-warning-container",
  },
  CONFIRMED: {
    label: "Confirmed",
    className: "bg-success-container text-on-success-container",
  },
  PROCESSING: {
    label: "Processing",
    className: "bg-warning-container text-on-warning-container",
  },
  PACKED: {
    label: "Packed",
    className: "bg-info-container text-on-info-container",
  },
  SHIPPED: {
    label: "Shipped",
    className: "bg-info-container text-on-info-container",
  },
  OUT_FOR_DELIVERY: {
    label: "Out for delivery",
    className: "bg-info-container text-on-info-container",
  },
  DELIVERED: {
    label: "Delivered",
    className: "bg-success-container text-on-success-container",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-error-container text-on-error-container",
  },
  RETURNED: {
    label: "Returned",
    className: "bg-error-container text-on-error-container",
  },
};

const STAT_BAR_CLASS = {
  success: "bg-success",
  primary: "bg-primary",
  warning: "bg-warning",
  error: "bg-error",
} as const;

interface DashboardViewProps {
  initialData?: DashboardData;
}

export function DashboardView({ initialData }: DashboardViewProps) {
  const [data, setData] = useState<DashboardData>(
    () => initialData ?? createEmptyDashboardData()
  );
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`Dashboard request failed (${res.status})`);
        }
        const json = (await res.json()) as DashboardData;
        if (active) {
          setData(json);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load dashboard data"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (!initialData) {
      loadDashboard();
    }

    return () => {
      active = false;
    };
  }, [initialData]);

  const filteredOrders = useMemo(
    () => filterRecentOrders(data.recentOrders, searchQuery),
    [data.recentOrders, searchQuery]
  );

  const maxDailyRevenue = useMemo(() => {
    const peak = Math.max(
      ...data.salesSeries.map((d) => d.b2bRevenue + d.b2cRevenue),
      0
    );
    return peak > 0 ? peak : 1;
  }, [data.salesSeries]);

  const alertCount =
    data.kpis.lowStockProducts + data.kpis.pendingB2BApprovals;

  return (
    <AdminShell
      pendingB2BCount={data.kpis.pendingB2BApprovals}
      alertCount={alertCount}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-2xl lg:text-[28px] font-bold text-on-surface tracking-tight">
            Executive Overview
          </h1>
          <p className="text-sm text-on-surface-variant">
            Real-time B2C retail &amp; B2B wholesale operations across VRShop1.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/reports"
            className="inline-flex items-center gap-1.5 bg-surface border border-outline-variant text-on-surface px-4 py-2 rounded-lg text-xs font-semibold hover:border-primary transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export Report</span>
          </Link>
          <Link
            href="/products/new"
            className="inline-flex items-center gap-1.5 bg-primary text-on-primary px-4 py-2 rounded-lg text-xs font-semibold hover:bg-secondary transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-error/30 bg-error-container px-4 py-3 text-sm text-on-error-container"
        >
          {error}
        </div>
      ) : null}

      {/* 8 KPI Cards */}
      <section
        aria-label="Key Performance Indicators"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <KpiCard
          title="Total Revenue"
          value={loading ? "..." : formatINR(data.kpis.totalRevenue)}
          subtitle="B2C + B2B combined"
          icon={<CreditCard className="w-5 h-5 text-primary" />}
        />
        <KpiCard
          title="Total Orders"
          value={loading ? "..." : data.kpis.totalOrders.toLocaleString("en-IN")}
          subtitle="All order statuses"
          icon={<ShoppingBag className="w-5 h-5 text-primary" />}
        />
        <KpiCard
          title="Total Customers"
          value={loading ? "..." : data.kpis.totalCustomers.toLocaleString("en-IN")}
          subtitle={`${data.kpis.b2cCustomers} B2C · ${data.kpis.b2bCustomers} B2B`}
          icon={<Users className="w-5 h-5 text-primary" />}
        />
        <KpiCard
          title="B2B Customers"
          value={loading ? "..." : data.kpis.b2bCustomers.toLocaleString("en-IN")}
          subtitle="Approved wholesale accounts"
          subtitleTone="primary"
          icon={<Store className="w-5 h-5 text-secondary-purple" />}
        />
        <KpiCard
          title="Pending B2B Approvals"
          value={
            loading ? "..." : data.kpis.pendingB2BApprovals.toLocaleString("en-IN")
          }
          subtitle="GST & PAN review needed"
          subtitleTone={data.kpis.pendingB2BApprovals > 0 ? "warning" : "muted"}
          icon={<Clock className="w-5 h-5 text-warning" />}
        />
        <KpiCard
          title="Total Products"
          value={loading ? "..." : data.kpis.totalProducts.toLocaleString("en-IN")}
          subtitle={`Across ${data.kpis.totalBrands} mobile brands`}
          icon={<Package className="w-5 h-5 text-primary" />}
        />
        <KpiCard
          title="Low Stock Products"
          value={
            loading ? "..." : data.kpis.lowStockProducts.toLocaleString("en-IN")
          }
          subtitle="Below low-stock threshold"
          valueTone={data.kpis.lowStockProducts > 0 ? "error" : "default"}
          icon={<AlertTriangle className="w-5 h-5 text-error" />}
        />
        <KpiCard
          title="Pending Orders"
          value={loading ? "..." : data.kpis.pendingOrders.toLocaleString("en-IN")}
          subtitle="Ready for processing"
          icon={<Truck className="w-5 h-5 text-info" />}
        />
      </section>

      {/* Charts Row: Sales Chart + Order Statistics */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 bg-surface border border-outline-variant rounded-xl p-4 shadow-xs flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-lg font-bold text-on-surface">
                Sales Revenue (B2C vs B2B)
              </h2>
              <p className="text-xs text-on-surface-variant">
                Last 7 days gross merchandise value
              </p>
            </div>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-on-surface">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" /> B2B
                Wholesale
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-on-surface">
                <span className="w-2.5 h-2.5 rounded-full bg-light-purple" /> B2C
                Retail
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-52 pt-4 border-b border-outline-variant pb-2">
            {data.salesSeries.map((point) => {
              const total = point.b2bRevenue + point.b2cRevenue;
              const b2bPct =
                total > 0 ? Math.max((point.b2bRevenue / maxDailyRevenue) * 100, 4) : 2;
              const b2cPct =
                total > 0 ? Math.max((point.b2cRevenue / maxDailyRevenue) * 100, 4) : 2;

              return (
                <div
                  key={point.day}
                  className="flex flex-col items-center gap-1 h-full justify-end"
                >
                  <div
                    className="w-full max-w-[36px] flex flex-col justify-end gap-0.5 h-36"
                    title={`${point.day}: B2B ${formatINR(point.b2bRevenue)} · B2C ${formatINR(point.b2cRevenue)}`}
                  >
                    <div
                      className="bg-light-purple rounded-t-sm transition-all"
                      style={{ height: `${b2cPct}%` }}
                    />
                    <div
                      className="bg-primary rounded-b-sm transition-all"
                      style={{ height: `${b2bPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-on-surface-variant">
                    {point.day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-surface border border-outline-variant rounded-xl p-4 shadow-xs flex flex-col gap-4">
          <h2 className="font-headline text-lg font-bold text-on-surface">
            Order Statistics
          </h2>
          <div className="flex flex-col gap-4">
            {data.orderStats.map((stat) => (
              <div key={stat.label} className="flex flex-col gap-1">
                <div className="flex justify-between text-sm">
                  <span className="text-on-surface">{stat.label}</span>
                  <span className="font-title font-semibold text-on-surface tabular-nums">
                    {stat.count.toLocaleString("en-IN")} ({stat.percentage}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                  <div
                    className={`h-full rounded-full ${STAT_BAR_CLASS[stat.tone]}`}
                    style={{ width: `${Math.min(Math.max(stat.percentage, 0), 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Grid: Recent Orders Table + Low-Stock & B2B Alerts */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-lg font-bold text-on-surface">
              Recent Orders
            </h2>
            <Link
              href="/orders"
              className="text-xs font-semibold text-primary hover:underline"
            >
              View All Orders
            </Link>
          </div>

          <div className="bg-surface border border-outline-variant rounded-xl overflow-x-auto shadow-xs">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap">
                    Order ID
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap">
                    Customer
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap">
                    Type
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap">
                    Amount
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-sm text-on-surface-variant"
                    >
                      {searchQuery.trim()
                        ? "No orders match your search filter."
                        : "No orders recorded yet. Orders from PostgreSQL will appear here."}
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => {
                    const badge = ORDER_STATUS_BADGE[order.status];
                    return (
                      <tr key={order.id} className="hover:bg-surface-container-low">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-mono text-[13px] font-medium text-primary">
                            {order.orderNumber}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-on-surface">
                          {order.customerName}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              order.customerType === "B2B"
                                ? "bg-primary-container text-on-primary-container"
                                : "bg-surface-container-high text-on-surface"
                            }`}
                          >
                            {order.customerType}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-on-surface tabular-nums">
                          {formatINR(order.amount)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="bg-surface border border-outline-variant rounded-xl p-4 shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-bold text-on-surface">
                Low-Stock Alerts
              </h2>
              <Link
                href="/inventory"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Restock
              </Link>
            </div>
            {data.lowStockAlerts.length === 0 ? (
              <p className="text-xs text-on-surface-variant py-2">
                No low-stock alerts at this time.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {data.lowStockAlerts.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container-low"
                  >
                    <div>
                      <p className="text-sm font-semibold text-on-surface">
                        {item.name}
                      </p>
                      <p className="font-mono text-[11px] text-on-surface-variant">
                        {item.sku}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                        item.availableStock === 0
                          ? "bg-error-container text-on-error-container"
                          : "bg-warning-container text-on-warning-container"
                      }`}
                    >
                      {item.availableStock} left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-surface border border-outline-variant rounded-xl p-4 shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-lg font-bold text-on-surface truncate">
                B2B Applications
              </h2>
              <Link
                href="/b2b-applications"
                className="text-xs font-semibold text-primary hover:underline shrink-0"
              >
                Review
              </Link>
            </div>
            {data.pendingB2BApplications.length === 0 ? (
              <p className="text-xs text-on-surface-variant py-2">
                No pending B2B applications awaiting review.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {data.pendingB2BApplications.map((app) => (
                  <div
                    key={app.id}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container-low"
                  >
                    <div>
                      <p className="text-sm font-semibold text-on-surface">
                        {app.businessName}
                      </p>
                      <p className="font-mono text-[11px] text-on-surface-variant">
                        {app.gstNumber ? `GST: ${app.gstNumber}` : "GST pending"}
                      </p>
                    </div>
                    <Link
                      href={`/b2b-applications?id=${encodeURIComponent(app.id)}`}
                      className="px-3 py-1 rounded-lg bg-primary text-on-primary text-[11px] font-semibold hover:bg-secondary"
                    >
                      Review
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </AdminShell>
  );
}

interface KpiCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  valueTone?: "default" | "error";
  subtitleTone?: "muted" | "primary" | "warning" | "success";
}

function KpiCard({
  title,
  value,
  subtitle,
  icon,
  valueTone = "default",
  subtitleTone = "muted",
}: KpiCardProps) {
  const subtitleClass =
    subtitleTone === "primary"
      ? "text-primary"
      : subtitleTone === "warning"
        ? "text-warning"
        : subtitleTone === "success"
          ? "text-success"
          : "text-on-surface-variant";

  return (
    <article className="bg-surface border border-outline-variant rounded-xl p-4 shadow-xs flex flex-col gap-1">
      <header className="flex items-center justify-between">
        <h2 className="font-label text-xs font-semibold text-on-surface-variant">
          {title}
        </h2>
        {icon}
      </header>
      <p
        className={`font-headline text-[22px] font-bold tabular-nums leading-7 ${
          valueTone === "error" ? "text-error" : "text-on-surface"
        }`}
      >
        {value}
      </p>
      <p className={`text-xs ${subtitleClass}`}>{subtitle}</p>
    </article>
  );
}
