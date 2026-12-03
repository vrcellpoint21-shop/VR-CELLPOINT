"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminShell } from "./AdminShell";

interface CustomerRow {
  id: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  customerType: string;
  businessName: string | null;
  isActive: boolean;
  orderCount: number;
}

export function CustomersView() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const loadCustomers = async () => {
    const res = await fetch("/api/admin/customers");
    const json = (await res.json()) as { customers?: CustomerRow[] };
    setCustomers(json.customers ?? []);
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/customers")
      .then((res) => res.json() as Promise<{ customers?: CustomerRow[] }>)
      .then((json) => {
        if (!cancelled) setCustomers(json.customers ?? []);
      })
      .catch(() => {
        if (!cancelled) setFeedback({ type: "err", text: "Unable to load customers." });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.mobileNumber.includes(q) ||
        (c.businessName ?? "").toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  const toggleStatus = async (customer: CustomerRow) => {
    const action = customer.isActive ? "SUSPEND" : "ACTIVATE";
    const res = await fetch("/api/admin/customers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId: customer.id, action }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error ?? "Action failed." });
      return;
    }
    setFeedback({
      type: "ok",
      text: `${customer.fullName} ${action === "SUSPEND" ? "suspended" : "activated"}.`,
    });
    await loadCustomers();
  };

  return (
    <AdminShell searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
            Customers Directory
          </h1>
          <p className="text-sm text-on-surface-variant">
            Manage B2C retail buyers, B2B partners, and account suspension status.
          </p>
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
              Loading customers...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-on-surface">
                No customers registered yet
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                B2C and B2B customers who register from the mobile app will appear here.
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Customer</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Mobile</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Type</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Orders</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3 text-sm font-semibold text-on-surface">
                      {c.fullName}
                      <span className="block text-xs font-normal text-on-surface-variant">
                        {c.businessName ? `${c.businessName} · ` : ""}
                        {c.email}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-on-surface">
                      {c.mobileNumber}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${
                          c.customerType === "APPROVED_B2B"
                            ? "bg-success-container text-on-success-container"
                            : c.customerType === "SUSPENDED"
                            ? "bg-error-container text-on-error-container"
                            : "bg-primary-container text-on-primary-container"
                        }`}
                      >
                        {c.customerType}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums">{c.orderCount}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void toggleStatus(c)}
                        className={`text-xs font-semibold ${
                          c.isActive ? "text-error" : "text-success"
                        } hover:underline`}
                      >
                        {c.isActive ? "Suspend" : "Activate"}
                      </button>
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
