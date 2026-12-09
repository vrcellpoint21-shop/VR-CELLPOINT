"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { formatINR } from "@/features/catalog/services/pricing";

interface ReturnOrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  updatedAt: string;
}

export function ReturnsView() {
  const [rows, setRows] = useState<ReturnOrderRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/returns")
      .then((res) => res.json() as Promise<{ returns?: ReturnOrderRow[] }>)
      .then((json) => {
        if (!cancelled) setRows(json.returns ?? []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
            Returns &amp; Cancellations
          </h1>
          <p className="text-sm text-on-surface-variant">
            Monitor cancelled orders, return requests, and refund statuses.
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface shadow-sm">
          {loading ? (
            <div className="p-8 text-center text-sm text-on-surface-variant">
              Loading returns &amp; cancellations...
            </div>
          ) : rows.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-on-surface">
                No returns or cancellations
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                Cancelled or returned orders will appear here with inventory release &amp; refund tracking.
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Order #</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Customer</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Amount</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Order Status</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">
                      {r.orderNumber}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-on-surface">
                      {r.customerName}
                      <span className="block text-xs font-normal text-on-surface-variant">
                        {r.customerEmail}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold tabular-nums">
                      {formatINR(r.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">{r.status}</td>
                    <td className="px-4 py-3 text-xs text-on-surface-variant">
                      {r.paymentStatus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
