"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import type { InventoryItemRow, StockMovementRow } from "@/features/catalog/services/inventory";

type StockFilter = "ALL" | "LOW_STOCK" | "OUT_OF_STOCK";

export function InventoryView() {
  const [items, setItems] = useState<InventoryItemRow[]>([]);
  const [movements, setMovements] = useState<StockMovementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<StockFilter>("ALL");
  const [selectedItem, setSelectedItem] = useState<InventoryItemRow | null>(null);
  const [quickProductId, setQuickProductId] = useState("");
  const [quickType, setQuickType] = useState<"PURCHASE_IN" | "ADJUSTMENT" | "RETURN_IN">(
    "PURCHASE_IN"
  );
  const [quickQty, setQuickQty] = useState("10");
  const [deltaInput, setDeltaInput] = useState("10");
  const [movementType, setMovementType] = useState<
    "PURCHASE_IN" | "ADJUSTMENT" | "RETURN_IN"
  >("PURCHASE_IN");
  const [notesInput, setNotesInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const loadInventory = async () => {
    const res = await fetch("/api/admin/inventory");
    const json = (await res.json()) as {
      items?: InventoryItemRow[];
      movements?: StockMovementRow[];
    };
    setItems(json.items ?? []);
    setMovements(json.movements ?? []);
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/inventory")
      .then(
        (res) =>
          res.json() as Promise<{
            items?: InventoryItemRow[];
            movements?: StockMovementRow[];
          }>
      )
      .then((json) => {
        if (!cancelled) {
          setItems(json.items ?? []);
          setMovements(json.movements ?? []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFeedback({ type: "err", text: "Unable to load inventory." });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    const totalUnits = items.reduce((sum, i) => sum + i.quantity, 0);
    const reservedUnits = items.reduce((sum, i) => sum + i.reservedQty, 0);
    const lowStockCount = items.filter(
      (i) => i.availableQty > 0 && i.availableQty <= i.lowStockThreshold
    ).length;
    const outOfStockCount = items.filter((i) => i.availableQty <= 0).length;
    return {
      totalSkus: items.length,
      totalUnits,
      reservedUnits,
      lowStockCount,
      outOfStockCount,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchQuery =
        !q ||
        item.sku.toLowerCase().includes(q) ||
        item.productName.toLowerCase().includes(q);
      const matchFilter =
        filter === "ALL" ||
        (filter === "OUT_OF_STOCK" && item.availableQty <= 0) ||
        (filter === "LOW_STOCK" && item.availableQty <= item.lowStockThreshold);
      return matchQuery && matchFilter;
    });
  }, [items, searchQuery, filter]);

  const handleQuickAdjust = async () => {
    if (!quickProductId) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: quickProductId,
          type: quickType,
          quantityDelta: Number(quickQty),
          notes: "Quick stock adjustment",
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Quick adjustment failed." });
        return;
      }
      setFeedback({ type: "ok", text: "Stock adjusted successfully." });
      await loadInventory();
    } catch {
      setFeedback({ type: "err", text: "Network error adjusting stock." });
    } finally {
      setSaving(false);
    }
  };

  const handleAdjustStock = async () => {
    if (!selectedItem) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedItem.productId,
          type: movementType,
          quantityDelta: Number(deltaInput),
          notes: notesInput || undefined,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Adjustment failed." });
        return;
      }
      setSelectedItem(null);
      setNotesInput("");
      setFeedback({
        type: "ok",
        text: `Updated stock for ${selectedItem.sku}.`,
      });
      await loadInventory();
    } catch {
      setFeedback({ type: "err", text: "Network error adjusting stock." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      alertCount={stats.lowStockCount}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Centralized Inventory
            </h1>
            <p className="text-sm text-on-surface-variant">
              Monitor real-time available stock, reserved checkout units, and stock movements.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(["ALL", "LOW_STOCK", "OUT_OF_STOCK"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  filter === f
                    ? "bg-primary text-on-primary"
                    : "border border-outline-variant bg-surface text-on-surface-variant"
                }`}
              >
                {f === "ALL" ? "All SKUs" : f === "LOW_STOCK" ? "Low Stock" : "Out of Stock"}
              </button>
            ))}
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs font-medium text-on-surface-variant">Tracked SKUs</p>
            <p className="mt-1 font-display text-2xl font-bold text-on-surface tabular-nums">
              {stats.totalSkus}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs font-medium text-on-surface-variant">Total On-Hand Units</p>
            <p className="mt-1 font-display text-2xl font-bold text-on-surface tabular-nums">
              {stats.totalUnits}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs font-medium text-on-surface-variant">Reserved Units</p>
            <p className="mt-1 font-display text-2xl font-bold text-primary tabular-nums">
              {stats.reservedUnits}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs font-medium text-on-surface-variant">Low-Stock Alerts</p>
            <p className="mt-1 font-display text-2xl font-bold text-warning tabular-nums">
              {stats.lowStockCount}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs font-medium text-on-surface-variant">Out of Stock</p>
            <p className="mt-1 font-display text-2xl font-bold text-error tabular-nums">
              {stats.outOfStockCount}
            </p>
          </div>
        </div>

        {/* Quick Stock Adjustment Bar */}
        <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-1 min-w-[200px] flex-col gap-1 text-xs font-semibold text-on-surface">
              Quick Stock Adjustment â€” Select SKU
              <select
                value={quickProductId}
                onChange={(e) => setQuickProductId(e.target.value)}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
              >
                <option value="">Choose SKU...</option>
                {items.map((item) => (
                  <option key={item.productId} value={item.productId}>
                    {item.sku} â€” {item.productName} ({item.availableQty} avail)
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
              Type
              <select
                value={quickType}
                onChange={(e) =>
                  setQuickType(e.target.value as "PURCHASE_IN" | "ADJUSTMENT" | "RETURN_IN")
                }
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
              >
                <option value="PURCHASE_IN">Restock (+)</option>
                <option value="ADJUSTMENT">Manual Adjust (+/-)</option>
                <option value="RETURN_IN">Return In (+)</option>
              </select>
            </label>
            <label className="flex w-24 flex-col gap-1 text-xs font-semibold text-on-surface">
              Qty
              <input
                type="number"
                value={quickQty}
                onChange={(e) => setQuickQty(e.target.value)}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
              />
            </label>
            <button
              type="button"
              disabled={saving || !quickProductId}
              onClick={() => void handleQuickAdjust()}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-50"
            >
              {saving ? "Applying..." : "Apply Adjustment"}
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

        {selectedItem ? (
          <div className="rounded-xl border border-primary/30 bg-surface p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-on-surface">
                  Adjust Stock â€” {selectedItem.productName}
                </h2>
                <p className="font-mono text-xs text-primary">
                  {selectedItem.sku} Â· On-hand: {selectedItem.quantity} Â· Reserved:{" "}
                  {selectedItem.reservedQty}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="text-xs font-semibold text-on-surface-variant"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                Movement Type
                <select
                  value={movementType}
                  onChange={(e) =>
                    setMovementType(
                      e.target.value as "PURCHASE_IN" | "ADJUSTMENT" | "RETURN_IN"
                    )
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                >
                  <option value="PURCHASE_IN">Purchase Stock In (+)</option>
                  <option value="ADJUSTMENT">Manual Adjustment (+/-)</option>
                  <option value="RETURN_IN">Customer Return In (+)</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                Quantity Delta (use negative to deduct)
                <input
                  type="number"
                  value={deltaInput}
                  onChange={(e) => setDeltaInput(e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                Notes / Reason
                <input
                  type="text"
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="e.g. Supplier invoice #401"
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                />
              </label>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleAdjustStock()}
                className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-60"
              >
                {saving ? "Applying..." : "Apply Adjustment"}
              </button>
            </div>
          </div>
        ) : null}

        <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface shadow-sm">
          {loading ? (
            <div className="p-8 text-center text-sm text-on-surface-variant">
              Loading inventory...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-on-surface">
                No inventory records match this view
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                Products created in the catalog automatically appear here with centralized stock tracking.
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">SKU</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Product</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">On-Hand</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Reserved</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Available</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3 font-mono text-xs text-primary whitespace-nowrap">
                      {item.sku}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-on-surface">
                      {item.productName}
                      <span className="block text-xs font-normal text-on-surface-variant">
                        {item.brandName} Â· {item.categoryName}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums">{item.quantity}</td>
                    <td className="px-4 py-3 text-sm text-on-surface-variant tabular-nums">
                      {item.reservedQty}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold tabular-nums ${
                          item.availableQty <= 0
                            ? "bg-error-container text-on-error-container"
                            : item.availableQty <= item.lowStockThreshold
                            ? "bg-warning-container text-on-warning-container"
                            : "bg-success-container text-on-success-container"
                        }`}
                      >
                        {item.availableQty} avail
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Adjust Stock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Recent Stock Movements */}
        <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
          <h2 className="mb-3 font-display text-base font-bold text-on-surface">
            Recent Stock Movements ({movements.length})
          </h2>
          {movements.length === 0 ? (
            <p className="text-xs text-on-surface-variant">
              No stock movements recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-outline-variant text-on-surface-variant">
                  <tr>
                    <th className="py-2 pr-4">SKU</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Delta</th>
                    <th className="py-2 pr-4">Balance After</th>
                    <th className="py-2">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {movements.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2 pr-4 font-mono text-primary">{m.sku}</td>
                      <td className="py-2 pr-4 font-semibold">{m.type}</td>
                      <td
                        className={`py-2 pr-4 font-semibold tabular-nums ${
                          m.quantityDelta >= 0 ? "text-success" : "text-error"
                        }`}
                      >
                        {m.quantityDelta >= 0
                          ? `+${m.quantityDelta}`
                          : m.quantityDelta}
                      </td>
                      <td className="py-2 pr-4 tabular-nums">{m.balanceAfter}</td>
                      <td className="py-2 text-on-surface-variant">
                        {m.notes ?? "â€”"}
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
