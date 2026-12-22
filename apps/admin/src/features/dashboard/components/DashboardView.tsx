"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  CreditCard,
  Download,
  Package,
  Plus,
  ShoppingBag,
  Truck,
  Users,
} from "lucide-react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { AdminPageHeader } from "../../../shared/components/ui/AdminPageHeader";
import { TableSkeleton } from "../../../shared/components/ui/TableSkeleton";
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
    className: "bg-amber-50 text-amber-700 border border-amber-200",
  },
  CONFIRMED: {
    label: "Confirmed",
    className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  },
  PROCESSING: {
    label: "Processing",
    className: "bg-amber-50 text-amber-700 border border-amber-200",
  },
  PACKED: {
    label: "Packed",
    className: "bg-sky-50 text-sky-700 border border-sky-200",
  },
  SHIPPED: {
    label: "Shipped",
    className: "bg-sky-50 text-sky-700 border border-sky-200",
  },
  OUT_FOR_DELIVERY: {
    label: "Out for delivery",
    className: "bg-sky-50 text-sky-700 border border-sky-200",
  },
  DELIVERED: {
    label: "Delivered",
    className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-rose-50 text-rose-700 border border-rose-200",
  },
  RETURNED: {
    label: "Returned",
    className: "bg-rose-50 text-rose-700 border border-rose-200",
  },
};

const STAT_BAR_CLASS = {
  success: "bg-emerald-500",
  primary: "bg-primary",
  warning: "bg-amber-500",
  error: "bg-rose-500",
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
      <AdminPageHeader
        title="Dashboard"
        subtitle="Overview of orders, revenue, customers, and items needing attention."
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/reports"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              <span>Reports</span>
            </Link>
            <Link
              href="/products/new"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-semibold text-white shadow-xs transition hover:bg-secondary active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Product</span>
            </Link>
          </div>
        }
      />

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      ) : null}

      {/* 4 Primary KPI Cards */}
      <section
        aria-label="Key Performance Indicators"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          href="/orders"
          title="Total Revenue"
          value={loading ? "—" : formatINR(data.kpis.totalRevenue)}
          subtitle="B2C + B2B combined"
          icon={<CreditCard className="h-5 w-5 text-primary" />}
          iconBg="bg-primary/10"
        />
        <KpiCard
          href="/orders"
          title="Total Orders"
          value={loading ? "—" : data.kpis.totalOrders.toLocaleString("en-IN")}
          subtitle={`${data.kpis.pendingOrders.toLocaleString("en-IN")} pending fulfillment`}
          icon={<ShoppingBag className="h-5 w-5 text-primary" />}
          iconBg="bg-primary/10"
        />
        <KpiCard
          href="/customers"
          title="Customers"
          value={loading ? "—" : data.kpis.totalCustomers.toLocaleString("en-IN")}
          subtitle={`${data.kpis.b2cCustomers} B2C · ${data.kpis.b2bCustomers} B2B`}
          icon={<Users className="h-5 w-5 text-primary" />}
          iconBg="bg-primary/10"
        />
        <KpiCard
          href="/products"
          title="Catalog & Stock"
          value={loading ? "—" : data.kpis.totalProducts.toLocaleString("en-IN")}
          subtitle={`${data.kpis.totalBrands} brands · ${data.kpis.lowStockProducts} low stock`}
          highlightWarning={data.kpis.lowStockProducts > 0}
          icon={<Package className="h-5 w-5 text-primary" />}
          iconBg="bg-primary/10"
        />
      </section>

      {/* Action Strip (only highlights pending work) */}
      <section
        aria-label="Quick Actions"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        <ActionPill
          href="/orders"
          icon={<Truck className="h-4 w-4 text-sky-600" />}
          label="Pending Orders"
          count={data.kpis.pendingOrders}
          tone="sky"
        />
        <ActionPill
          href="/b2b-applications"
          icon={<Clock className="h-4 w-4 text-amber-600" />}
          label="Pending B2B Approvals"
          count={data.kpis.pendingB2BApprovals}
          tone="amber"
        />
        <ActionPill
          href="/inventory"
          icon={<AlertTriangle className="h-4 w-4 text-rose-600" />}
          label="Low Stock Products"
          count={data.kpis.lowStockProducts}
          tone="rose"
        />
      </section>

      {/* Main Content: Recent Orders + Analytics & Alerts */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Left 2 Columns: Revenue Chart + Recent Orders */}
        <div className="flex flex-col gap-4 xl:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  7-Day Sales Revenue
                </h2>
                <p className="text-xs text-slate-500">
                  Daily B2C retail and B2B wholesale revenue
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" /> B2B
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-300" /> B2C
                </span>
              </div>
            </div>

            <div className="grid h-44 grid-cols-7 items-end gap-3 border-b border-slate-200 pb-2 pt-2">
              {data.salesSeries.map((point) => {
                const total = point.b2bRevenue + point.b2cRevenue;
                const b2bPct =
                  total > 0
                    ? Math.max((point.b2bRevenue / maxDailyRevenue) * 100, 4)
                    : 2;
                const b2cPct =
                  total > 0
                    ? Math.max((point.b2cRevenue / maxDailyRevenue) * 100, 4)
                    : 2;

                return (
                  <div
                    key={point.day}
                    className="flex h-full flex-col items-center justify-end gap-1.5"
                  >
                    <div
                      className="flex h-32 w-full max-w-[32px] flex-col justify-end gap-0.5"
                      title={`${point.day}: B2B ${formatINR(point.b2bRevenue)} · B2C ${formatINR(point.b2cRevenue)}`}
                    >
                      <div
                        className="rounded-t-sm bg-sky-300 transition-all"
                        style={{ height: `${b2cPct}%` }}
                      />
                      <div
                        className="rounded-b-sm bg-primary transition-all"
                        style={{ height: `${b2bPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">
                      {point.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h2 className="text-sm font-bold text-slate-900">Recent Orders</h2>
              <Link
                href="/orders"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <span>View All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Order ID
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Customer
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Type
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Amount
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <TableSkeleton rows={5} columns={5} />
                  ) : filteredOrders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-sm text-slate-500"
                      >
                        {searchQuery.trim()
                          ? "No orders match your search filter."
                          : "No orders recorded yet."}
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.slice(0, 6).map((order) => {
                      const badge = ORDER_STATUS_BADGE[order.status];
                      return (
                        <tr
                          key={order.id}
                          className="transition hover:bg-slate-50/80"
                        >
                          <td className="whitespace-nowrap px-4 py-3">
                            <Link
                              href={`/orders/${encodeURIComponent(order.id)}`}
                              className="font-mono text-[13px] font-semibold text-primary hover:underline"
                            >
                              {order.orderNumber}
                            </Link>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-slate-800">
                            {order.customerName}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                order.customerType === "B2B"
                                  ? "bg-primary/10 text-primary"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {order.customerType}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold tabular-nums text-slate-900">
                            {formatINR(order.amount)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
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
        </div>

        {/* Right Column: Order Breakdown + Action Alerts */}
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-4 text-sm font-bold text-slate-900">
              Order Breakdown
            </h2>
            <div className="flex flex-col gap-3.5">
              {data.orderStats.map((stat) => (
                <div key={stat.label} className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-600">{stat.label}</span>
                    <span className="font-semibold tabular-nums text-slate-900">
                      {stat.count.toLocaleString("en-IN")} ({stat.percentage}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${STAT_BAR_CLASS[stat.tone]}`}
                      style={{
                        width: `${Math.min(Math.max(stat.percentage, 0), 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                B2B Approvals
              </h2>
              <Link
                href="/b2b-applications"
                className="text-xs font-semibold text-primary hover:underline"
              >
                View All
              </Link>
            </div>
            {data.pendingB2BApplications.length === 0 ? (
              <p className="text-xs text-slate-500">
                All B2B applications are reviewed.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {data.pendingB2BApplications.slice(0, 4).map((app) => (
                  <div
                    key={app.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {app.businessName}
                      </p>
                      <p className="truncate font-mono text-[11px] text-slate-500">
                        {app.gstNumber ? `GST: ${app.gstNumber}` : "GST pending"}
                      </p>
                    </div>
                    <Link
                      href={`/b2b-applications?id=${encodeURIComponent(app.id)}`}
                      className="shrink-0 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-secondary"
                    >
                      Review
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">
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
              <p className="text-xs text-slate-500">
                All tracked products are adequately stocked.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {data.lowStockAlerts.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {item.name}
                      </p>
                      <p className="truncate font-mono text-[11px] text-slate-500">
                        {item.id}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                        item.availableStock === 0
                          ? "bg-rose-50 text-rose-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {item.availableStock} left
                    </span>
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

function KpiCard({
  href,
  title,
  value,
  subtitle,
  icon,
  iconBg,
  highlightWarning,
}: {
  href: string;
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  iconBg: string;
  highlightWarning?: boolean;
}) {
  return (
    <Link
      href={href}
      className="group flex items-start justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-primary/40 hover:shadow-xs"
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{title}</p>
        <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-slate-900">
          {value}
        </p>
        <p
          className={`mt-1 text-xs ${
            highlightWarning ? "font-medium text-rose-600" : "text-slate-500"
          }`}
        >
          {subtitle}
        </p>
      </div>
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
      >
        {icon}
      </div>
    </Link>
  );
}

function ActionPill({
  href,
  icon,
  label,
  count,
  tone,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  count: number;
  tone: "sky" | "amber" | "rose";
}) {
  const badgeClass =
    count === 0
      ? "bg-slate-100 text-slate-600"
      : tone === "sky"
        ? "bg-sky-50 text-sky-700"
        : tone === "amber"
          ? "bg-amber-50 text-amber-700"
          : "bg-rose-50 text-rose-700";

  return (
    <Link
      href={href}
      className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 transition hover:border-primary/40"
    >
      <div className="flex items-center gap-2.5">
        {icon}
        <span className="text-xs font-semibold text-slate-800">{label}</span>
      </div>
      <span
        className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${badgeClass}`}
      >
        {count.toLocaleString("en-IN")}
      </span>
    </Link>
  );
}
