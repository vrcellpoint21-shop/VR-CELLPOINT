"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { OrderStatus } from "@prisma/client";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { AdminOrderRow, ORDER_STATUS_FLOW } from "@/features/orders/services/orders";
import { formatINR } from "@/features/catalog/services/pricing";

const ALL_STATUSES: OrderStatus[] = [...ORDER_STATUS_FLOW, "CANCELLED", "RETURNED"];

export function OrdersView() {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | OrderStatus>("ALL");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const loadOrders = async () => {
    const res = await fetch("/api/admin/orders");
    const json = (await res.json()) as { orders?: AdminOrderRow[] };
    setOrders(json.orders ?? []);
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/orders")
      .then((res) => res.json() as Promise<{ orders?: AdminOrderRow[] }>)
      .then((json) => {
        if (!cancelled) setOrders(json.orders ?? []);
      })
      .catch(() => {
        if (!cancelled) {
          setFeedback({ type: "err", text: "Unable to load orders." });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      const matchQuery =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q);
      const matchStatus = statusFilter === "ALL" || o.status === statusFilter;
      return matchQuery && matchStatus;
    });
  }, [orders, searchQuery, statusFilter]);

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    setUpdatingId(orderId);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, status }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Status update failed." });
        return;
      }
      setFeedback({ type: "ok", text: `Order updated to ${status}.` });
      await loadOrders();
    } catch {
      setFeedback({ type: "err", text: "Network error updating order." });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AdminShell searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Orders Management
            </h1>
            <p className="text-sm text-on-surface-variant">
              Track B2C &amp; B2B orders, verify Cashfree payment status, and manage fulfillment.
            </p>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "ALL" | OrderStatus)}
            className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs font-semibold text-on-surface"
          >
            <option value="ALL">All Statuses</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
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
              Loading orders...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-on-surface">
                No orders placed yet
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                Orders placed from the mobile app will appear here with Cashfree payment and fulfillment tracking.
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Order #</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Customer</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Items</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Total</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Payment</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-primary whitespace-nowrap">
                      <Link href={`/orders/${order.id}`} className="hover:underline">
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-on-surface">
                      {order.customerName}
                      <span className="block text-xs font-normal text-on-surface-variant">
                        {order.customerTypeSnapshot} · {order.customerEmail}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums">{order.itemCount}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-on-surface tabular-nums">
                      {formatINR(order.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${
                          order.paymentStatus === "SUCCESS"
                            ? "bg-success-container text-on-success-container"
                            : order.paymentStatus === "FAILED"
                            ? "bg-error-container text-on-error-container"
                            : "bg-warning-container text-on-warning-container"
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        disabled={updatingId === order.id}
                        value={order.status}
                        onChange={(e) =>
                          void handleStatusChange(
                            order.id,
                            e.target.value as OrderStatus
                          )
                        }
                        className="rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1.5 text-xs font-semibold text-on-surface"
                      >
                        {ALL_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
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
