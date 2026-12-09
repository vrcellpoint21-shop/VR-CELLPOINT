"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { formatINR } from "@/features/catalog/services/pricing";

interface PaymentRow {
  id: string;
  orderNumber: string;
  customerName: string;
  gateway: string;
  gatewayOrderId: string;
  gatewayPaymentId: string | null;
  amount: number;
  status: string;
  paymentMethod: string | null;
}

interface WebhookRow {
  id: string;
  eventType: string;
  gatewayOrderId: string | null;
  signatureValid: boolean;
  processedAt: string;
}

export function PaymentsView() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/payments")
      .then(
        (res) =>
          res.json() as Promise<{
            payments?: PaymentRow[];
            webhooks?: WebhookRow[];
          }>
      )
      .then((json) => {
        if (!cancelled) {
          setPayments(json.payments ?? []);
          setWebhooks(json.webhooks ?? []);
        }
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
            Payments &amp; Cashfree Webhooks
          </h1>
          <p className="text-sm text-on-surface-variant">
            Inspect Cashfree payment transactions, verification status, and webhook logs.
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface shadow-sm">
          {loading ? (
            <div className="p-8 text-center text-sm text-on-surface-variant">
              Loading payments...
            </div>
          ) : payments.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-on-surface">
                No payment transactions yet
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                Cashfree transactions from mobile checkout will appear here.
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Order #</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Gateway ID</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Customer</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Amount</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">
                      {p.orderNumber}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-on-surface">
                      {p.gatewayOrderId}
                    </td>
                    <td className="px-4 py-3 text-sm text-on-surface">
                      {p.customerName}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold tabular-nums">
                      {formatINR(p.amount)}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">{p.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
          <h2 className="mb-3 font-display text-base font-bold text-on-surface">
            Recent Webhook Events ({webhooks.length})
          </h2>
          {webhooks.length === 0 ? (
            <p className="text-xs text-on-surface-variant">
              No Cashfree webhooks received yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-outline-variant text-on-surface-variant">
                  <tr>
                    <th className="py-2 pr-4">Event</th>
                    <th className="py-2 pr-4">Gateway Order</th>
                    <th className="py-2 pr-4">Signature</th>
                    <th className="py-2">Processed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {webhooks.map((w) => (
                    <tr key={w.id}>
                      <td className="py-2 pr-4 font-mono font-semibold">{w.eventType}</td>
                      <td className="py-2 pr-4 font-mono">{w.gatewayOrderId ?? "â€”"}</td>
                      <td className="py-2 pr-4">
                        <span
                          className={`rounded-full px-2 py-0.5 font-semibold ${
                            w.signatureValid
                              ? "bg-success-container text-on-success-container"
                              : "bg-error-container text-on-error-container"
                          }`}
                        >
                          {w.signatureValid ? "Valid" : "Invalid"}
                        </span>
                      </td>
                      <td className="py-2 text-on-surface-variant">
                        {new Date(w.processedAt).toLocaleString()}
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
