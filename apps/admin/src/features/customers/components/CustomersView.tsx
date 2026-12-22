"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { ActionInfoMenu } from "../../../shared/components/ui/ActionInfoMenu";
import { AdminPageHeader } from "../../../shared/components/ui/AdminPageHeader";
import { AdminToast } from "../../../shared/components/ui/AdminToast";
import { TableSkeleton } from "../../../shared/components/ui/TableSkeleton";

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
  const [typeFilter, setTypeFilter] = useState<"ALL" | "B2C" | "B2B">("ALL");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    fullName: "",
    email: "",
    mobileNumber: "",
    customerType: "B2C",
    password: "",
  });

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

  const counts = useMemo(() => {
    const b2b = customers.filter((c) => c.customerType === "APPROVED_B2B").length;
    const b2c = customers.length - b2b;
    return { all: customers.length, b2c, b2b };
  }, [customers]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers.filter((c) => {
      const matchesType =
        typeFilter === "ALL" ||
        (typeFilter === "B2B" && c.customerType === "APPROVED_B2B") ||
        (typeFilter === "B2C" && c.customerType !== "APPROVED_B2B");
      if (!matchesType) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.mobileNumber.includes(q) ||
        (c.businessName ?? "").toLowerCase().includes(q)
      );
    });
  }, [customers, searchQuery, typeFilter]);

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

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCustomer),
      });
      const json = (await res.json().catch(() => null)) as {
        error?: string;
        customer?: { id: string };
      } | null;
      if (!res.ok) {
        setFeedback({ type: "err", text: json?.error ?? "Failed to create customer." });
        return;
      }
      setFeedback({ type: "ok", text: "Customer created." });
      setShowAdd(false);
      setNewCustomer({ fullName: "", email: "", mobileNumber: "", customerType: "B2C", password: "" });
      await loadCustomers();
    } catch {
      setFeedback({ type: "err", text: "Network error creating customer." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <div className="flex flex-col gap-5">
        <AdminPageHeader
          title="Customers Directory"
          subtitle="Manage B2C retail buyers, B2B partners, and account suspension status."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: "ALL", label: `All (${counts.all})` },
                  { key: "B2C", label: `B2C Retail (${counts.b2c})` },
                  { key: "B2B", label: `B2B Wholesale (${counts.b2b})` },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setTypeFilter(pill.key)}
                  className={`h-8 rounded-full px-3.5 text-[12px] font-semibold transition-colors ${
                    typeFilter === pill.key
                      ? "bg-primary text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-primary"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowAdd((p) => !p)}
                className="h-9 rounded-lg bg-primary px-4 text-[13px] font-semibold text-white shadow-xs transition hover:bg-secondary active:scale-[0.98]"
              >
                {showAdd ? "Close Form" : "+ Add Customer"}
              </button>
            </div>
          }
        />

        <AdminToast feedback={feedback} onDismiss={() => setFeedback(null)} />

        {showAdd ? (
          <form
            onSubmit={handleCreate}
            className="grid gap-4 rounded-xl border border-outline-variant bg-surface p-5 shadow-sm md:grid-cols-2"
          >
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface">
              Full Name
              <input
                required
                value={newCustomer.fullName}
                onChange={(e) =>
                  setNewCustomer({ ...newCustomer, fullName: e.target.value })
                }
                placeholder="Customer full name"
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface">
              Email
              <input
                required
                type="email"
                value={newCustomer.email}
                onChange={(e) =>
                  setNewCustomer({ ...newCustomer, email: e.target.value })
                }
                placeholder="customer@email.com"
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface">
              Mobile (10 digits)
              <input
                required
                inputMode="numeric"
                value={newCustomer.mobileNumber}
                onChange={(e) =>
                  setNewCustomer({
                    ...newCustomer,
                    mobileNumber: e.target.value.replace(/\D/g, "").slice(0, 10),
                  })
                }
                placeholder="9876543210"
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface">
              Customer Group
              <select
                value={newCustomer.customerType}
                onChange={(e) =>
                  setNewCustomer({ ...newCustomer, customerType: e.target.value })
                }
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
              >
                <option value="B2C">B2C — Retail</option>
                <option value="APPROVED_B2B">B2B — Wholesale</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface md:col-span-2">
              Initial Password (6+ characters)
              <input
                required
                minLength={6}
                type="text"
                value={newCustomer.password}
                onChange={(e) =>
                  setNewCustomer({ ...newCustomer, password: e.target.value })
                }
                placeholder="Shared with the customer for first sign-in"
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
              />
            </label>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-on-primary hover:bg-secondary disabled:opacity-60"
              >
                {saving ? "Creating..." : "Create Customer"}
              </button>
            </div>
          </form>
        ) : null}

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          {loading ? (
            <table className="w-full border-collapse text-left">
              <tbody>
                <TableSkeleton columns={5} rows={5} />
              </tbody>
            </table>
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
                      <span className="block font-mono text-[11px] font-medium text-primary">
                        {c.id}
                      </span>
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
                    <td className="px-4 py-3 text-right">
                      <ActionInfoMenu
                        label={`Actions for ${c.fullName}`}
                        items={[
                          {
                            label: "View Details",
                            tone: "primary",
                            href: `/customers/${c.id}`,
                          },
                          {
                            label: c.isActive ? "Suspend" : "Activate",
                            tone: c.isActive ? "danger" : "default",
                            dividerBefore: true,
                            onClick: () => void toggleStatus(c),
                          },
                        ]}
                      />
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
