"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "./AdminShell";
import { formatINR } from "@/lib/pricing";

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

export function ReportsView() {
  const [data, setData] = useState<ReportsPayload | null>(null);
  const [loading, setLoading] = useState(true);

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

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
            Reports &amp; Audit Logs
          </h1>
          <p className="text-sm text-on-surface-variant">
            Real-time sales analytics across B2C &amp; B2B channels and system audit trail.
          </p>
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
