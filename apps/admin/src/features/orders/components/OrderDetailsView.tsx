"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { formatINR } from "@/features/catalog/services/pricing";

interface OrderDetailPayload {
  order: {
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    customerTypeSnapshot: string;
    customer: { fullName: string; email: string; mobileNumber: string };
    shippingAddress: {
      recipientName?: string;
      phone?: string;
      line1?: string;
      city?: string;
      state?: string;
      postalCode?: string;
    };
    subtotal: number;
    discountAmount: number;
    taxAmount: number;
    shippingCharge: number;
    totalAmount: number;
    createdAt: string;
    items: Array<{
      id: string;
      productNameSnapshot: string;
      skuSnapshot: string;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
    }>;
    statusHistory: Array<{
      id: string;
      status: string;
      notes: string | null;
      createdAt: string;
    }>;
  };
}

export function OrderDetailsView({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<OrderDetailPayload["order"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [markingShipped, setMarkingShipped] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const fetchOrder = async () => {
    const res = await fetch(`/api/admin/orders/${orderId}`);
    const json = (await res.json()) as OrderDetailPayload;
    if (json.order) setOrder(json.order);
  };

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/orders/${orderId}`)
      .then((res) => res.json() as Promise<OrderDetailPayload>)
      .then((json) => {
        if (!cancelled && json.order) setOrder(json.order);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  const handleMarkShipped = async () => {
    if (!order) return;
    setMarkingShipped(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, status: "SHIPPED" }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Failed to mark order as shipped." });
        return;
      }
      setFeedback({ type: "ok", text: `Order #${order.orderNumber} marked as SHIPPED.` });
      await fetchOrder();
    } catch {
      setFeedback({ type: "err", text: "Network error updating order status." });
    } finally {
      setMarkingShipped(false);
    }
  };

  const handleDownloadInvoice = () => {
    if (!order) return;
    const rows = order.items
      .map(
        (i) =>
          `${i.skuSnapshot} | ${i.productNameSnapshot} | Qty: ${i.quantity} | Unit: ${formatINR(i.unitPrice)} | Total: ${formatINR(i.totalPrice)}`
      )
      .join("\n");
    const content = [
      `VRShop1 (VRShop1) â€” GST TAX INVOICE`,
      `Order #: ${order.orderNumber}`,
      `Date: ${new Date(order.createdAt).toLocaleString()}`,
      `Status: ${order.status} | Payment: ${order.paymentStatus}`,
      ``,
      `Buyer: ${order.customer.fullName} (${order.customer.email})`,
      `Mobile: ${order.customer.mobileNumber}`,
      `Ship To: ${order.shippingAddress.line1 ?? ""}, ${order.shippingAddress.city ?? ""}, ${order.shippingAddress.state ?? ""} - ${order.shippingAddress.postalCode ?? ""}`,
      ``,
      `ITEMS:`,
      rows,
      ``,
      `Subtotal: ${formatINR(order.subtotal)}`,
      `Discount: -${formatINR(order.discountAmount)}`,
      `GST Tax: ${formatINR(order.taxAmount)}`,
      `Shipping: ${formatINR(order.shippingCharge)}`,
      `Grand Total: ${formatINR(order.totalAmount)}`,
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `GST-Invoice-${order.orderNumber}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              {order ? `Order #${order.orderNumber}` : "Order Details"}
            </h1>
            <p className="text-sm text-on-surface-variant">
              Line items, shipping address, tax breakdown, and status history.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {order ? (
              <>
                <button
                  type="button"
                  onClick={handleDownloadInvoice}
                  className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-xs font-semibold text-on-surface hover:border-primary"
                >
                  Download GST Invoice
                </button>
                <button
                  type="button"
                  disabled={
                    markingShipped ||
                    order.status === "SHIPPED" ||
                    order.status === "DELIVERED" ||
                    order.status === "CANCELLED"
                  }
                  onClick={() => void handleMarkShipped()}
                  className="rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-50"
                >
                  {markingShipped
                    ? "Updating..."
                    : order.status === "SHIPPED"
                    ? "Shipped"
                    : "Mark as Shipped"}
                </button>
              </>
            ) : null}
            <Link
              href="/orders"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-xs font-semibold text-on-surface hover:border-primary"
            >
              â† Back to Orders
            </Link>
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

        {loading ? (
          <div className="rounded-xl border border-outline-variant bg-surface p-8 text-center text-sm text-on-surface-variant">
            Loading order details...
          </div>
        ) : !order ? (
          <div className="rounded-xl border border-outline-variant bg-surface p-8 text-center text-sm text-on-surface-variant">
            Order not found.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 flex flex-col gap-4">
              <div className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
                <h2 className="mb-3 font-display text-base font-bold text-on-surface">
                  Line Items
                </h2>
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="border-b border-outline-variant text-xs text-on-surface-variant">
                    <tr>
                      <th className="py-2">SKU</th>
                      <th className="py-2">Product</th>
                      <th className="py-2">Qty</th>
                      <th className="py-2">Unit</th>
                      <th className="py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {order.items.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 font-mono text-xs text-primary">
                          {item.skuSnapshot}
                        </td>
                        <td className="py-2.5 font-medium">
                          {item.productNameSnapshot}
                        </td>
                        <td className="py-2.5 tabular-nums">{item.quantity}</td>
                        <td className="py-2.5 tabular-nums">
                          {formatINR(item.unitPrice)}
                        </td>
                        <td className="py-2.5 text-right font-semibold tabular-nums">
                          {formatINR(item.totalPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
                <h2 className="mb-3 font-display text-base font-bold text-on-surface">
                  Status Timeline
                </h2>
                <ul className="flex flex-col gap-2 text-xs">
                  {order.statusHistory.map((h) => (
                    <li
                      key={h.id}
                      className="flex items-center justify-between border-b border-outline-variant pb-2"
                    >
                      <div>
                        <span className="font-semibold text-primary">{h.status}</span>
                        {h.notes ? (
                          <span className="ml-2 text-on-surface-variant">{h.notes}</span>
                        ) : null}
                      </div>
                      <span className="text-on-surface-variant">
                        {new Date(h.createdAt).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <aside className="flex flex-col gap-4">
              <div className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm text-sm">
                <h2 className="mb-3 font-display text-base font-bold text-on-surface">
                  Customer &amp; Shipping
                </h2>
                <p className="font-semibold text-on-surface">{order.customer.fullName}</p>
                <p className="text-xs text-on-surface-variant">{order.customer.email}</p>
                <p className="mt-2 text-xs text-on-surface-variant">
                  {[
                    order.shippingAddress?.line1,
                    order.shippingAddress?.city,
                    order.shippingAddress?.state,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                  {order.shippingAddress?.postalCode
                    ? ` - ${order.shippingAddress.postalCode}`
                    : ""}
                </p>
              </div>

              <div className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm text-sm flex flex-col gap-2">
                <h2 className="mb-1 font-display text-base font-bold text-on-surface">
                  Payment Summary
                </h2>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Subtotal</span>
                  <span>{formatINR(order.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Discount</span>
                  <span>-{formatINR(order.discountAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">GST Tax</span>
                  <span>{formatINR(order.taxAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Shipping</span>
                  <span>{formatINR(order.shippingCharge)}</span>
                </div>
                <div className="mt-2 flex justify-between border-t border-outline-variant pt-2 font-bold text-primary">
                  <span>Total</span>
                  <span>{formatINR(order.totalAmount)}</span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
