"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { ActionInfoMenu } from "../../../shared/components/ui/ActionInfoMenu";
import {
  PricingProductRow,
  PricingSummaryPayload,
  PricingTabKey,
  formatINR,
  validatePricingUpdate,
} from "@/features/catalog/services/pricing";

const PRICING_TABS: Array<{ key: PricingTabKey; label: string }> = [
  { key: "retail", label: "Retail Pricing (B2C)" },
  { key: "wholesale", label: "Wholesale Pricing (B2B)" },
];

export function PricingView() {
  const [data, setData] = useState<PricingSummaryPayload>({
    products: [],
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<PricingTabKey>("retail");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingProduct, setEditingProduct] = useState<PricingProductRow | null>(null);
  const [retailInput, setRetailInput] = useState("");
  const [wholesaleInput, setWholesaleInput] = useState("");
  const [minQtyInput, setMinQtyInput] = useState("");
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
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data.products;
    return data.products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)
    );
  }, [data.products, searchQuery]);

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
      setFeedback({ type: "ok", text: `Updated pricing for ${editingProduct.id}.` });
      await loadPricing();
    } catch {
      setFeedback({ type: "err", text: "Network error while saving pricing." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Pricing Management
            </h1>
            <p className="text-sm text-on-surface-variant">
              Configure retail prices and wholesale margins.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadPricing()}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-colors hover:bg-secondary"
          >
            Refresh Pricing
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

        {/* Pricing Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-outline-variant pb-3">
          {PRICING_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === tab.key
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Inline Edit Drawer */}
        {editingProduct ? (
          <div className="rounded-xl border border-primary/40 bg-surface p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-on-surface">
                  Update Pricing: {editingProduct.name} ({editingProduct.id})
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Server-enforced validation ensures wholesale never exceeds retail.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="text-xs font-semibold text-on-surface-variant hover:text-on-surface"
              >
                Cancel
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant">
                Retail Price (₹)
                <input
                  type="number"
                  min={1}
                  value={retailInput}
                  onChange={(e) => setRetailInput(e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant">
                Wholesale Price (₹)
                <input
                  type="number"
                  min={1}
                  value={wholesaleInput}
                  onChange={(e) => setWholesaleInput(e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant">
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

        {/* Retail & Wholesale Products Table */}
        <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface shadow-sm">
          {loading ? (
            <div className="p-8 text-center text-sm text-on-surface-variant">
              Loading pricing rules...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-on-surface">
                No pricing rules found
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                Add products in the Catalogue first to manage retail and wholesale pricing.
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Product ID</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Product Name</th>
                  {activeTab === "retail" ? (
                    <>
                      <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Retail Price (B2C)</th>
                      <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">MRP</th>
                      <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">GST %</th>
                    </>
                  ) : (
                    <>
                      <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Wholesale Price (B2B)</th>
                      <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Retail Price</th>
                      <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Min B2B Qty</th>
                    </>
                  )}
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filteredProducts.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3 font-mono text-xs text-primary whitespace-nowrap">
                      {row.id}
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
                          {row.mrp ? formatINR(row.mrp) : "—"}
                        </td>
                        <td className="px-4 py-3 text-sm text-on-surface-variant tabular-nums">
                          {row.taxRate}%
                        </td>
                      </>
                    ) : (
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
                    )}
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <ActionInfoMenu
                        label={`Actions for ${row.name}`}
                        items={[
                          {
                            label: "Edit Price",
                            tone: "primary",
                            onClick: () => openEditor(row),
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
