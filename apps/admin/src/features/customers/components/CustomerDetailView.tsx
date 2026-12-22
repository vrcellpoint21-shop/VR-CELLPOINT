"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { formatINR } from "@/features/catalog/services/pricing";

interface Address {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

interface OrderRow {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  itemCount: number;
  createdAt: string;
}

interface ActivityRow {
  id: string;
  action: string;
  actorType: string;
  createdAt: string;
}

interface CustomPriceRow {
  id: string;
  productId: string;
  productName: string;
  price: number;
}

interface CustomerDetail {
  id: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  customerType: string;
  isEmailVerified: boolean;
  isMobileVerified: boolean;
  isActive: boolean;
  createdAt: string;
  orderCount: number;
  wishlistCount: number;
  b2bApplication: {
    id: string;
    status: string;
    businessName: string;
    ownerName: string;
    contactNumber: string;
    email: string;
    businessType: string;
    gstNumber: string | null;
    panNumber: string | null;
    businessAddress: string;
    reviewNotes: string | null;
    reviewedAt: string | null;
    documents: Array<{
      id: string;
      documentType: string;
      fileUrl: string;
      fileName: string;
      uploadedAt: string;
    }>;
  } | null;
  addresses: Address[];
  orders: OrderRow[];
  customPrices: CustomPriceRow[];
}

const statusBadge = (status: string) => {
  const s = status.toUpperCase();
  if (s === "DELIVERED" || s === "SUCCESS")
    return "bg-success-container text-on-success-container";
  if (s === "CANCELLED" || s === "FAILED" || s === "REJECTED")
    return "bg-error-container text-on-error-container";
  if (s === "PENDING" || s === "PENDING_PAYMENT")
    return "bg-warning-container text-on-warning-container";
  return "bg-info-container text-on-info-container";
};

export function CustomerDetailView() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<
    "profile" | "orders" | "addresses" | "pricing" | "activity"
  >("profile");

  // Edit form state
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    mobileNumber: "",
    customerType: "B2C",
    newPassword: "",
  });

  const load = async () => {
    if (!id) return;
    const res = await fetch(`/api/admin/customers/${id}`);
    if (res.ok) {
      const json = (await res.json()) as {
        customer: CustomerDetail;
        activities: ActivityRow[];
      };
      setCustomer(json.customer);
      setActivities(json.activities);
      setForm({
        fullName: json.customer.fullName,
        email: json.customer.email,
        mobileNumber: json.customer.mobileNumber,
        customerType: json.customer.customerType,
        newPassword: "",
      });
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!id) return;
    fetch(`/api/admin/customers/${id}`)
      .then(async (res) => {
        if (!res.ok) return;
        const json = (await res.json()) as {
          customer: CustomerDetail;
          activities: ActivityRow[];
        };
        setCustomer(json.customer);
        setActivities(json.activities);
        setForm({
          fullName: json.customer.fullName,
          email: json.customer.email,
          mobileNumber: json.customer.mobileNumber,
          customerType: json.customer.customerType,
          newPassword: "",
        });
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    setFeedback(null);
    try {
      const payload: Record<string, string> = {
        fullName: form.fullName,
        email: form.email,
        mobileNumber: form.mobileNumber,
        customerType: form.customerType,
      };
      if (form.newPassword.length >= 6) payload.newPassword = form.newPassword;

      const res = await fetch(`/api/admin/customers/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setFeedback({ type: "err", text: json?.error ?? "Failed to save." });
        return;
      }
      setFeedback({ type: "ok", text: "Customer updated." });
      setEditing(false);
      setForm((f) => ({ ...f, newPassword: "" }));
      setLoading(true);
      await load();
    } catch {
      setFeedback({ type: "err", text: "Network error saving." });
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async () => {
    if (!customer) return;
    const res = await fetch("/api/admin/customers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: customer.id,
        action: customer.isActive ? "SUSPEND" : "ACTIVATE",
      }),
    });
    if (res.ok) {
      setLoading(true);
      await load();
    }
  };

  if (loading) {
    return (
      <AdminShell>
        <p className="p-8 text-center text-sm text-on-surface-variant">
          Loading customer...
        </p>
      </AdminShell>
    );
  }

  if (!customer) {
    return (
      <AdminShell>
        <div className="p-8 text-center">
          <p className="text-sm font-semibold text-on-surface">Customer not found</p>
          <Link href="/customers" className="mt-2 inline-block text-xs font-semibold text-primary hover:underline">
            ← Back to Customer Directory
          </Link>
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary-container flex items-center justify-center text-xl font-bold text-on-primary-container">
              {customer.fullName.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-[26px] font-bold leading-tight text-on-surface">
                  {customer.fullName}
                </h1>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge(
                    customer.isActive ? "ACTIVE" : "CANCELLED"
                  )}`}
                >
                  {customer.isActive ? "ACTIVE" : "SUSPENDED"}
                </span>
              </div>
              <p className="text-sm text-on-surface-variant">
                {customer.email} · +91 {customer.mobileNumber} ·{" "}
                {customer.customerType === "APPROVED_B2B" ? "Approved B2B" : customer.customerType}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => void toggleActive()}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
                customer.isActive
                  ? "border border-error text-error hover:bg-error-container"
                  : "bg-primary text-on-primary hover:bg-secondary"
              }`}
            >
              {customer.isActive ? "Suspend Account" : "Activate Account"}
            </button>
            <button
              onClick={() => setEditing((p) => !p)}
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-xs font-semibold text-on-surface hover:border-primary"
            >
              {editing ? "Cancel Edit" : "Edit Customer"}
            </button>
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

        {/* KPI strip */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { label: "Total Orders", value: String(customer.orderCount) },
            { label: "Lifetime Value", value: formatINR(customer.orders.reduce((s, o) => s + o.totalAmount, 0)) },
            { label: "Wishlist Items", value: String(customer.wishlistCount) },
            {
              label: "Customer Since",
              value: new Date(customer.createdAt).toLocaleDateString(),
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
                {kpi.label}
              </p>
              <p className="mt-1 font-display text-xl font-bold tabular-nums text-on-surface">
                {kpi.value}
              </p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-outline-variant">
          {(
            [
              ["profile", "Profile"],
              ["orders", `Orders (${customer.orders.length})`],
              ["addresses", `Addresses (${customer.addresses.length})`],
              ["pricing", `Special Pricing (${customer.customPrices.length})`],
              ["activity", "Activity History"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-3.5 py-2 text-xs font-semibold ${
                tab === key
                  ? "border-b-2 border-primary text-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Edit form */}
        {editing && tab === "profile" ? (
          <form
            onSubmit={handleSave}
            className="grid gap-4 rounded-xl border border-outline-variant bg-surface p-5 shadow-sm md:grid-cols-2"
          >
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface">
              Full Name
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface">
              Email
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface">
              Mobile Number
              <input
                required
                value={form.mobileNumber}
                onChange={(e) =>
                  setForm({ ...form, mobileNumber: e.target.value.replace(/\D/g, "").slice(0, 10) })
                }
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface">
              Customer Group / Type
              <select
                value={form.customerType}
                onChange={(e) => setForm({ ...form, customerType: e.target.value })}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
              >
                <option value="B2C">B2C — Retail</option>
                <option value="APPROVED_B2B">B2B — Wholesale</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface md:col-span-2">
              Reset Password (optional, 6+ characters)
              <input
                type="password"
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                placeholder="Leave blank to keep the current password"
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
              />
            </label>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-on-primary hover:bg-secondary disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        ) : null}

        {/* Tab: Profile */}
        {tab === "profile" ? (
          <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
                <h2 className="mb-3 font-display text-base font-bold text-on-surface">
                  Account Details
                </h2>
                <dl className="divide-y divide-outline-variant text-sm">
                  {[
                    ["Customer ID", customer.id],
                    ["Full Name", customer.fullName],
                    ["Email", `${customer.email || "—"} ${customer.isEmailVerified ? "✓" : ""}`],
                    ["Mobile", `+91 ${customer.mobileNumber} ${customer.isMobileVerified ? "✓" : ""}`],
                    ["Type", customer.customerType],
                    ["Status", customer.isActive ? "Active" : "Suspended"],
                    [
                      "Registered",
                      new Date(customer.createdAt).toLocaleString(),
                    ],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2 py-2">
                      <dt className="text-xs text-on-surface-variant">{k}</dt>
                      <dd className="max-w-[65%] break-words text-right font-semibold text-on-surface">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
                <h2 className="mb-3 font-display text-base font-bold text-on-surface">
                  B2B Business Information
                </h2>
                {customer.b2bApplication ? (
                  <div className="space-y-4">
                    <dl className="divide-y divide-outline-variant text-sm">
                      {[
                        ["Business Name", customer.b2bApplication.businessName],
                        ["Owner Name", customer.b2bApplication.ownerName],
                        ["Business Type", customer.b2bApplication.businessType],
                        ["Business Phone", customer.b2bApplication.contactNumber],
                        ["Business Email", customer.b2bApplication.email],
                        ["Business Address", customer.b2bApplication.businessAddress],
                        ["Application Status", customer.b2bApplication.status],
                        ["GSTIN", customer.b2bApplication.gstNumber ?? "—"],
                        ["PAN", customer.b2bApplication.panNumber ?? "—"],
                        ...(customer.b2bApplication.reviewNotes
                          ? [["Review Notes", customer.b2bApplication.reviewNotes]]
                          : []),
                      ].map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-2 py-2">
                          <dt className="text-xs text-on-surface-variant">{k}</dt>
                          <dd className="max-w-[65%] break-words text-right font-semibold text-on-surface">{v}</dd>
                        </div>
                      ))}
                    </dl>

                    {customer.b2bApplication.documents.length > 0 ? (
                      <div className="border-t border-outline-variant pt-3">
                        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                          Uploaded KYC Documents ({customer.b2bApplication.documents.length})
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {customer.b2bApplication.documents.map((doc) => (
                            <a
                              key={doc.id}
                              href={doc.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-2.5 rounded-lg border border-outline-variant bg-surface-container-low p-2 hover:border-primary"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={doc.fileUrl}
                                alt={doc.documentType}
                                className="h-10 w-10 rounded border border-outline-variant bg-white object-contain"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-on-surface">
                                  {doc.documentType}
                                </p>
                                <p className="truncate text-[11px] text-on-surface-variant">
                                  {doc.fileName}
                                </p>
                              </div>
                            </a>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-sm text-on-surface-variant">
                    No B2B application — this is a B2C retail customer.
                  </p>
                )}
              </div>
            </div>

            {/* Saved Addresses Overview */}
            <div className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-on-surface">
                  Saved Delivery Addresses ({customer.addresses.length})
                </h2>
              </div>
              {customer.addresses.length === 0 ? (
                <p className="text-sm text-on-surface-variant">
                  No saved addresses yet.
                </p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {customer.addresses.map((a) => (
                    <div
                      key={a.id}
                      className={`rounded-xl border bg-surface-container-low p-4 ${
                        a.isDefault ? "border-primary" : "border-outline-variant"
                      }`}
                    >
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wide text-on-surface">
                          {a.label}
                        </span>
                        {a.isDefault ? (
                          <span className="rounded-full bg-primary-container px-2 py-0.5 text-[10px] font-bold text-on-primary-container">
                            DEFAULT
                          </span>
                        ) : null}
                      </div>
                      <p className="text-sm font-semibold text-on-surface">{a.recipientName}</p>
                      <p className="text-xs text-on-surface-variant">{a.phone}</p>
                      <p className="mt-1 text-xs text-on-surface-variant">
                        {a.line1}
                        {a.line2 ? `, ${a.line2}` : ""}
                        <br />
                        {a.city}, {a.state} {a.postalCode}
                        <br />
                        {a.country}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}

        {/* Tab: Orders */}
        {tab === "orders" ? (
          <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface shadow-sm">
            {customer.orders.length === 0 ? (
              <p className="p-8 text-center text-sm text-on-surface-variant">
                No orders placed yet.
              </p>
            ) : (
              <table className="w-full border-collapse text-left">
                <thead className="border-b border-outline-variant bg-surface-container-low">
                  <tr>
                    {["Order #", "Items", "Total", "Payment", "Status", "Placed"].map((h) => (
                      <th key={h} className="px-4 py-3 text-xs font-semibold text-on-surface-variant">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {customer.orders.map((o) => (
                    <tr key={o.id} className="hover:bg-surface-container-low">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">
                        <Link href={`/orders/${o.id}`} className="hover:underline">
                          {o.orderNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-sm tabular-nums">{o.itemCount}</td>
                      <td className="px-4 py-3 text-sm font-semibold tabular-nums">
                        {formatINR(o.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge(o.paymentStatus)}`}>
                          {o.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge(o.status)}`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-on-surface-variant">
                        {new Date(o.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : null}

        {/* Tab: Addresses */}
        {tab === "addresses" ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {customer.addresses.length === 0 ? (
              <p className="p-6 text-sm text-on-surface-variant md:col-span-2 lg:col-span-3">
                No saved addresses. Addresses added from the mobile app will appear here.
              </p>
            ) : (
              customer.addresses.map((a) => (
                <div
                  key={a.id}
                  className={`rounded-xl border bg-surface p-4 shadow-sm ${
                    a.isDefault ? "border-primary" : "border-outline-variant"
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wide text-on-surface">
                      {a.label}
                    </span>
                    {a.isDefault ? (
                      <span className="rounded-full bg-primary-container px-2 py-0.5 text-[10px] font-bold text-on-primary-container">
                        DEFAULT
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm font-semibold text-on-surface">{a.recipientName}</p>
                  <p className="text-xs text-on-surface-variant">{a.phone}</p>
                  <p className="mt-1 text-xs text-on-surface-variant">
                    {a.line1}
                    {a.line2 ? `, ${a.line2}` : ""}
                    <br />
                    {a.city}, {a.state} {a.postalCode}
                    <br />
                    {a.country}
                  </p>
                </div>
              ))
            )}
          </div>
        ) : null}

        {/* Tab: Pricing */}
        {tab === "pricing" ? (
          <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface shadow-sm">
            {customer.customPrices.length === 0 ? (
              <p className="p-8 text-center text-sm text-on-surface-variant">
                No customer-specific prices. Set them from the Pricing module.
              </p>
            ) : (
              <table className="w-full border-collapse text-left">
                <thead className="border-b border-outline-variant bg-surface-container-low">
                  <tr>
                    {["Product", "Product ID", "Special Price"].map((h) => (
                      <th key={h} className="px-4 py-3 text-xs font-semibold text-on-surface-variant">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {customer.customPrices.map((cp) => (
                    <tr key={cp.id} className="hover:bg-surface-container-low">
                      <td className="px-4 py-3 text-sm text-on-surface">{cp.productName}</td>
                      <td className="px-4 py-3 font-mono text-xs text-on-surface">{cp.productId}</td>
                      <td className="px-4 py-3 text-sm font-semibold tabular-nums">
                        {formatINR(cp.price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : null}

        {/* Tab: Activity */}
        {tab === "activity" ? (
          <div className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
            {activities.length === 0 ? (
              <p className="text-sm text-on-surface-variant">
                No recorded activity for this customer yet.
              </p>
            ) : (
              <ol className="relative flex flex-col gap-4 border-l border-outline-variant pl-4">
                {activities.map((a) => (
                  <li key={a.id} className="relative">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-primary" />
                    <p className="text-sm font-semibold text-on-surface">{a.action}</p>
                    <p className="text-xs text-on-surface-variant">
                      {a.actorType} · {new Date(a.createdAt).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        ) : null}
      </div>
    </AdminShell>
  );
}
