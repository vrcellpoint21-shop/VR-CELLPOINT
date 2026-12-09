"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";

interface DispatchOrderRow {
  id: string;
  orderNumber: string;
  status: string;
  customerTypeSnapshot: string;
  customerName: string;
  itemCount: number;
  createdAt: string;
}

export function WarehouseView() {
  const [orders, setOrders] = useState<DispatchOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const loadQueue = async () => {
    const res = await fetch("/api/admin/orders");
    const json = (await res.json()) as { orders?: DispatchOrderRow[] };
    setOrders(json.orders ?? []);
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/orders")
      .then((res) => res.json() as Promise<{ orders?: DispatchOrderRow[] }>)
      .then((json) => {
        if (!cancelled) setOrders(json.orders ?? []);
      })
      .catch(() => {
        if (!cancelled) setFeedback({ type: "err", text: "Unable to load dispatch queue." });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    const toPack = orders.filter(
      (o) => o.status === "PENDING" || o.status === "CONFIRMED"
    ).length;
    const ready = orders.filter((o) => o.status === "PACKED").length;
    const dispatched = orders.filter(
      (o) => o.status === "SHIPPED" || o.status === "DELIVERED"
    ).length;
    return { toPack, ready, dispatched };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q)
    );
  }, [orders, searchQuery]);

  const handleMarkShipped = async (order: DispatchOrderRow) => {
    setFeedback(null);
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: order.id, status: "SHIPPED" }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error ?? "Failed to update dispatch status." });
      return;
    }
    setFeedback({ type: "ok", text: `Order #${order.orderNumber} marked as SHIPPED.` });
    await loadQueue();
  };

  const handlePrintAwb = (order: DispatchOrderRow) => {
    const text = `VRShop1 â€” AWB SHIPPING LABEL\nOrder: #${order.orderNumber}\nConsignee: ${order.customerName}\nChannel: ${order.customerTypeSnapshot}\nUnits: ${order.itemCount}\nStatus: ${order.status}`;
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `AWB-${order.orderNumber}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Warehouse Packing &amp; Dispatch
            </h1>
            <p className="text-sm text-on-surface-variant">
              Verify bin picks, apply warranty seals, and generate AWB shipping labels.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs font-medium text-on-surface-variant">To Pack</p>
            <p className="mt-1 font-display text-2xl font-bold text-warning tabular-nums">
              {stats.toPack}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs font-medium text-on-surface-variant">Ready for Pickup</p>
            <p className="mt-1 font-display text-2xl font-bold text-primary tabular-nums">
              {stats.ready}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs font-medium text-on-surface-variant">Dispatched</p>
            <p className="mt-1 font-display text-2xl font-bold text-success tabular-nums">
              {stats.dispatched}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs font-medium text-on-surface-variant">Total Queue</p>
            <p className="mt-1 font-display text-2xl font-bold text-on-surface tabular-nums">
              {orders.length}
            </p>
          </div>
        </div>

        {feedback ? (
          <div
            className={`rounded-lg px-4 py-3 text-sm font-medium ${
              feedback.type === "ok"
                ? "bg-success-container text-on-success-container"
                : "bg-error-container text-on-error-container"
            }`}
          >
            {feedback.text}
          </div>
        ) : null}

        <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface shadow-sm">
          {loading ? (
            <div className="p-8 text-center text-sm text-on-surface-variant">
              Loading dispatch queue...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-on-surface">
                No orders in dispatch queue
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                Orders placed from the mobile app will appear here for packing and AWB dispatch.
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Order ID</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Consignee</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Items</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Status</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">
                      #{o.orderNumber}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-on-surface">
                      {o.customerName}
                      <span className="block text-xs text-on-surface-variant">
                        {o.customerTypeSnapshot}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums">{o.itemCount} pcs</td>
                    <td className="px-4 py-3 text-xs">
                      <span className="rounded-full bg-primary-container px-2.5 py-0.5 font-semibold text-on-primary-container">
                        {o.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handlePrintAwb(o)}
                          className="rounded-lg border border-outline-variant px-2.5 py-1 text-xs font-semibold text-on-surface hover:border-primary"
                        >
                          Print AWB
                        </button>
                        {o.status !== "SHIPPED" &&
                        o.status !== "DELIVERED" &&
                        o.status !== "CANCELLED" &&
                        o.status !== "RETURNED" ? (
                          <button
                            type="button"
                            onClick={() => void handleMarkShipped(o)}
                            className="rounded-lg bg-primary px-2.5 py-1 text-xs font-semibold text-on-primary hover:bg-secondary"
                          >
                            Mark Shipped
                          </button>
                        ) : null}
                        <Link
                          href={`/orders/${o.id}`}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          Manifest
                        </Link>
                      </div>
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
