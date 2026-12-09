"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { formatINR } from "@/features/catalog/services/pricing";

interface ReportsPayload {
  summary: {
    totalCustomers: number;
    b2cCount: number;
    b2bApprovedCount: number;
    totalOrders: number;
    totalRevenue: number;
    b2bRevenue: number;
    b2cRevenue: number;
    lowStockCount: number;
  };
  auditLogs: Array<{
    id: string;
    actorType: string;
    actorId: string;
    action: string;
    entityType: string;
    entityId: string;
    createdAt: string;
  }>;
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
  const [dateRange, setDateRange] = useState<"7d" | "30d" | "90d" | "all">("30d");
  const [category, setCategory] = useState<ReportCategory>("Sales");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/reports")
      .then((res) => res.json() as Promise<ReportsPayload>)
      .then((json) => {
        if (!cancelled) setData(json);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const summary = data?.summary;
  const [exportState, setExportState] = useState<
    "idle" | "processing" | "completed"
  >("idle");
  const hasNoReportData =
    !loading &&
    (summary?.totalOrders ?? 0) === 0 &&
    (data?.auditLogs.length ?? 0) === 0;

  const handleDownloadCsv = () => {
    setExportState("processing");
    const lines = [
      ["Metric", "Value"],
      ["Report Category", category],
      ["Date Range", dateRange],
      ["Total Revenue", String(summary?.totalRevenue ?? 0)],
      ["B2B Wholesale Revenue", String(summary?.b2bRevenue ?? 0)],
      ["B2C Retail Revenue", String(summary?.b2cRevenue ?? 0)],
      ["Total Orders", String(summary?.totalOrders ?? 0)],
      ["Total Customers", String(summary?.totalCustomers ?? 0)],
      ["Low Stock SKUs", String(summary?.lowStockCount ?? 0)],
      [],
      ["Audit Action", "Actor Type", "Entity Type", "Entity ID", "Timestamp"],
      ...(data?.auditLogs ?? []).map((l) => [
        l.action,
        l.actorType,
        l.entityType,
        l.entityId,
        l.createdAt,
      ]),
    ];
    const csv = lines.map((row) => row.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vrcell-report-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${dateRange}.csv`;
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
              Reports &amp; Audit Logs
            </h1>
            <p className="text-sm text-on-surface-variant">
              Real-time sales analytics across B2C &amp; B2B channels and system audit trail.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as "7d" | "30d" | "90d" | "all")}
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
              disabled={exportState === "processing" || hasNoReportData}
              className="rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-50"
            >
              {exportState === "processing" ? "Exporting..." : "Download CSV"}
            </button>
          </div>
        </div>

        {exportState === "completed" && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
            Report export completed ({category} Â· {dateRange}).
          </div>
        )}

        {hasNoReportData && (
          <div className="rounded-xl border border-outline-variant bg-surface p-6 text-center text-xs text-on-surface-variant">
            No report data available for this period yet.
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {REPORT_CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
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
              {loading ? "â€”" : formatINR(summary?.totalRevenue ?? 0)}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs text-on-surface-variant">B2B Wholesale Revenue</p>
            <p className="mt-1 font-display text-2xl font-bold text-on-surface tabular-nums">
              {loading ? "â€”" : formatINR(summary?.b2bRevenue ?? 0)}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs text-on-surface-variant">B2C Retail Revenue</p>
            <p className="mt-1 font-display text-2xl font-bold text-on-surface tabular-nums">
              {loading ? "â€”" : formatINR(summary?.b2cRevenue ?? 0)}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs text-on-surface-variant">Total Orders</p>
            <p className="mt-1 font-display text-2xl font-bold text-on-surface tabular-nums">
              {loading ? "â€”" : summary?.totalOrders ?? 0}
            </p>
          </div>
        </div>

        <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
          <h2 className="mb-3 font-display text-base font-bold text-on-surface">
            Recent Audit Logs
          </h2>
          {!data || data.auditLogs.length === 0 ? (
            <p className="text-xs text-on-surface-variant">
              No audit log events recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-outline-variant text-on-surface-variant">
                  <tr>
                    <th className="py-2 pr-4">Action</th>
                    <th className="py-2 pr-4">Actor</th>
                    <th className="py-2 pr-4">Entity</th>
                    <th className="py-2">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {data.auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2 pr-4 font-mono font-semibold text-primary">
                        {log.action}
                      </td>
                      <td className="py-2 pr-4">{log.actorType}</td>
                      <td className="py-2 pr-4">
                        {log.entityType} ({log.entityId})
                      </td>
                      <td className="py-2 text-on-surface-variant">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
