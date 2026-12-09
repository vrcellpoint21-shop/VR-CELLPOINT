"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import {
  PricingProductRow,
  PricingSummaryPayload,
  PricingTabKey,
  formatINR,
  validatePricingUpdate,
} from "@/features/catalog/services/pricing";

const PRICING_TABS: Array<{ key: PricingTabKey; label: string }> = [
  { key: "quantity", label: "Quantity-Based Pricing" },
  { key: "retail", label: "Retail Pricing (B2C)" },
  { key: "wholesale", label: "Wholesale Pricing (B2B)" },
  { key: "groups", label: "Customer Groups" },
  { key: "customer_specific", label: "Customer-Specific" },
];

export function PricingView() {
  const [data, setData] = useState<PricingSummaryPayload>({
    products: [],
    customerOverrides: [],
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<PricingTabKey>("quantity");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingProduct, setEditingProduct] = useState<PricingProductRow | null>(null);
  const [retailInput, setRetailInput] = useState("");
  const [wholesaleInput, setWholesaleInput] = useState("");
  const [minQtyInput, setMinQtyInput] = useState("1");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  const loadPricing = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/pricing");
      if (!res.ok) throw new Error("Failed to load pricing");
      const json = (await res.json()) as PricingSummaryPayload;
      setData(json);
    } catch {
      setFeedback({ type: "err", text: "Unable to load pricing from PostgreSQL." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/pricing")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load pricing");
        return (await res.json()) as PricingSummaryPayload;
      })
      .then((json) => {
        if (!cancelled) {
          setData(json);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFeedback({ type: "err", text: "Unable to load pricing from PostgreSQL." });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data.products;
    return data.products.filter(
      (p) =>
        p.sku.toLowerCase().includes(q) || p.name.toLowerCase().includes(q)
    );
  }, [data.products, searchQuery]);

  const filteredOverrides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data.customerOverrides;
    return data.customerOverrides.filter(
      (o) =>
        o.sku.toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q)
    );
  }, [data.customerOverrides, searchQuery]);

  const openEditor = (product: PricingProductRow) => {
    setEditingProduct(product);
    setRetailInput(String(product.retailPrice));
    setWholesaleInput(String(product.wholesalePrice));
    setMinQtyInput(String(product.minOrderQtyB2B));
    setFeedback(null);
  };

  const handleSavePrice = async () => {
    if (!editingProduct) return;
    const retailPrice = Number(retailInput);
    const wholesalePrice = Number(wholesaleInput);
    const minOrderQtyB2B = Number(minQtyInput);

    const validation = validatePricingUpdate({ retailPrice, wholesalePrice });
    if (!validation.valid) {
      setFeedback({ type: "err", text: validation.error ?? "Invalid price." });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: editingProduct.id,
          retailPrice,
          wholesalePrice,
          minOrderQtyB2B,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Failed to update." });
        return;
      }
      setEditingProduct(null);
      setFeedback({ type: "ok", text: `Updated pricing for ${editingProduct.sku}.` });
      await loadPricing();
    } catch {
      setFeedback({ type: "err", text: "Network error while saving pricing." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Pricing Management
            </h1>
            <p className="text-sm text-on-surface-variant">
              Configure retail prices, wholesale margins, customer groups, and quantity tiers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadPricing()}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-colors hover:bg-secondary"
          >
            Refresh Pricing Rules
          </button>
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

        {/* 5 Pricing Tabs */}
        <nav
          aria-label="Pricing Modes"
          className="flex items-center gap-2 overflow-x-auto border-b border-outline-variant pb-3"
        >
          {PRICING_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-primary text-on-primary"
                    : "border border-outline-variant bg-surface text-on-surface-variant hover:text-primary"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Inline Edit Drawer */}
        {editingProduct ? (
          <div className="rounded-xl border border-primary/30 bg-surface p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-on-surface">
                  Edit Pricing â€” {editingProduct.name}
                </h2>
                <p className="font-mono text-xs text-primary">{editingProduct.sku}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="text-xs font-semibold text-on-surface-variant hover:text-on-surface"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                Retail Price (B2C â‚¹)
                <input
                  type="number"
                  min={1}
                  value={retailInput}
                  onChange={(e) => setRetailInput(e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                Wholesale Price (B2B â‚¹)
                <input
                  type="number"
                  min={1}
                  value={wholesaleInput}
                  onChange={(e) => setWholesaleInput(e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                Min B2B Order Qty
                <input
                  type="number"
                  min={1}
                  value={minQtyInput}
                  onChange={(e) => setMinQtyInput(e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
                />
              </label>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSavePrice()}
                className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Pricing"}
              </button>
            </div>
          </div>
        ) : null}

        {/* Customer Groups Summary Tab */}
        {activeTab === "groups" ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
              <span className="rounded-full bg-primary-container px-2.5 py-0.5 text-[11px] font-semibold text-on-primary-container">
                Retail Group
              </span>
              <h3 className="mt-3 font-display text-lg font-bold text-on-surface">
                B2C Individual Customers
              </h3>
              <p className="mt-1 text-sm text-on-surface-variant">
                Standard retail pricing applied automatically for individual buyers, pending B2B applicants, and unapproved accounts.
              </p>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
              <span className="rounded-full bg-success-container px-2.5 py-0.5 text-[11px] font-semibold text-on-success-container">
                Wholesale Group
              </span>
              <h3 className="mt-3 font-display text-lg font-bold text-on-surface">
                Approved B2B Partners
              </h3>
              <p className="mt-1 text-sm text-on-surface-variant">
                Server-enforced wholesale pricing unlocked only after admin approval of GST/PAN verification.
              </p>
            </div>
          </div>
        ) : activeTab === "customer_specific" ? (
          <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface shadow-sm">
            {loading ? (
              <div className="p-8 text-center text-sm text-on-surface-variant">
                Loading customer-specific overrides...
              </div>
            ) : filteredOverrides.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-semibold text-on-surface">
                  No customer-specific price overrides yet
                </p>
                <p className="mt-1 text-xs text-on-surface-variant">
                  Customer-specific contract prices created in PostgreSQL will appear here.
                </p>
              </div>
            ) : (
              <table className="w-full border-collapse text-left">
                <thead className="border-b border-outline-variant bg-surface-container-low">
                  <tr>
                    <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Customer</th>
                    <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">SKU</th>
                    <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Product</th>
                    <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Custom Price</th>
                    <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {filteredOverrides.map((row) => (
                    <tr key={row.id} className="hover:bg-surface-container-low">
                      <td className="px-4 py-3 text-sm font-semibold text-on-surface">
                        {row.customerName}
                        <span className="block text-xs font-normal text-on-surface-variant">
                          {row.customerEmail}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-primary">{row.sku}</td>
                      <td className="px-4 py-3 text-sm text-on-surface">{row.productName}</td>
                      <td className="px-4 py-3 text-sm font-semibold text-success tabular-nums">
                        {formatINR(row.customPrice)}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-semibold ${
                            row.isActive
                              ? "bg-success-container text-on-success-container"
                              : "bg-surface-container-high text-on-surface-variant"
                          }`}
                        >
                          {row.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface shadow-sm">
            {loading ? (
              <div className="p-8 text-center text-sm text-on-surface-variant">
                Loading product pricing rules...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-semibold text-on-surface">
                  No products in catalog yet
                </p>
                <p className="mt-1 text-xs text-on-surface-variant">
                  Add spare parts in the Products module to configure B2C retail, B2B wholesale, and quantity-tier pricing.
                </p>
              </div>
            ) : (
              <table className="w-full border-collapse text-left">
                <thead className="border-b border-outline-variant bg-surface-container-low">
                  <tr>
                    <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">SKU</th>
                    <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Product Name</th>
                    {activeTab === "retail" ? (
                      <>
                        <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Retail Price (B2C)</th>
                        <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">MRP</th>
                        <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">GST %</th>
                      </>
                    ) : activeTab === "wholesale" ? (
                      <>
                        <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Wholesale Price (B2B)</th>
                        <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Retail Price</th>
                        <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Min B2B Qty</th>
                      </>
                    ) : (
                      <>
                        <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">B2C (1â€“4)</th>
                        <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Tier 1 (5â€“19)</th>
                        <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Tier 2 (20+)</th>
                      </>
                    )}
                    <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {filteredProducts.map((row) => (
                    <tr key={row.id} className="hover:bg-surface-container-low">
                      <td className="px-4 py-3 font-mono text-xs text-primary whitespace-nowrap">
                        {row.sku}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-on-surface">
                        {row.name}
                      </td>
                      {activeTab === "retail" ? (
                        <>
                          <td className="px-4 py-3 text-sm font-semibold text-on-surface tabular-nums">
                            {formatINR(row.retailPrice)}
                          </td>
                          <td className="px-4 py-3 text-sm text-on-surface-variant tabular-nums">
                            {row.mrp ? formatINR(row.mrp) : "â€”"}
                          </td>
                          <td className="px-4 py-3 text-sm text-on-surface-variant tabular-nums">
                            {row.taxRate}%
                          </td>
                        </>
                      ) : activeTab === "wholesale" ? (
                        <>
                          <td className="px-4 py-3 text-sm font-semibold text-primary tabular-nums">
                            {formatINR(row.wholesalePrice)}
                          </td>
                          <td className="px-4 py-3 text-sm text-on-surface-variant tabular-nums">
                            {formatINR(row.retailPrice)}
                          </td>
                          <td className="px-4 py-3 text-sm text-on-surface tabular-nums">
                            {row.minOrderQtyB2B}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-4 py-3 text-sm text-on-surface tabular-nums">
                            {formatINR(row.retailPrice)}
                          </td>
                          <td className="px-4 py-3 text-sm font-semibold text-primary tabular-nums">
                            {formatINR(row.tier1Price)}
                          </td>
                          <td className="px-4 py-3 text-sm font-semibold text-success tabular-nums">
                            {formatINR(row.tier2Price)}
                          </td>
                        </>
                      )}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditor(row)}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          Edit Tiers
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
