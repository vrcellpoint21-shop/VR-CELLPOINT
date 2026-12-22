"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { AdminPageHeader } from "../../../shared/components/ui/AdminPageHeader";
import { AdminModal } from "../../../shared/components/ui/AdminModal";
import { AdminToast } from "../../../shared/components/ui/AdminToast";
import { ActionInfoMenu } from "../../../shared/components/ui/ActionInfoMenu";
import { TableSkeleton } from "../../../shared/components/ui/TableSkeleton";
import type { InventoryItemRow, StockMovementRow } from "@/features/catalog/services/inventory";

type StockFilter = "ALL" | "LOW_STOCK" | "OUT_OF_STOCK";

export function InventoryView() {
  const [items, setItems] = useState<InventoryItemRow[]>([]);
  const [movements, setMovements] = useState<StockMovementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<StockFilter>("ALL");
  const [selectedItem, setSelectedItem] = useState<InventoryItemRow | null>(null);
  const [deltaInput, setDeltaInput] = useState("");
  const [movementType, setMovementType] = useState<
    "PURCHASE_IN" | "ADJUSTMENT" | "RETURN_IN"
  >("PURCHASE_IN");
  const [notesInput, setNotesInput] = useState("");
  const [showMovements, setShowMovements] = useState(false);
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
      totalProducts: items.length,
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
        item.productId.toLowerCase().includes(q) ||
        item.productName.toLowerCase().includes(q);
      const matchFilter =
        filter === "ALL" ||
        (filter === "OUT_OF_STOCK" && item.availableQty <= 0) ||
        (filter === "LOW_STOCK" && item.availableQty <= item.lowStockThreshold);
      return matchQuery && matchFilter;
    });
  }, [items, searchQuery, filter]);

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
      setDeltaInput("");
      setNotesInput("");
      setFeedback({
        type: "ok",
        text: `Updated stock for ${selectedItem.productId}.`,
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
      <div className="flex flex-col gap-5">
        <AdminPageHeader
          title="Centralized Inventory"
          subtitle="Monitor available stock, reserved units, and quick stock adjustments."
          actions={
            <div className="flex items-center gap-1.5">
              {(["ALL", "LOW_STOCK", "OUT_OF_STOCK"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`h-8 rounded-lg px-3 text-[12px] font-semibold transition ${
                    filter === f
                      ? "bg-primary text-white shadow-xs"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {f === "ALL" ? "All Products" : f === "LOW_STOCK" ? "Low Stock" : "Out of Stock"}
                </button>
              ))}
            </div>
          }
        />

        <AdminToast feedback={feedback} onDismiss={() => setFeedback(null)} />

        {/* Simple 4-Card Summary Strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <p className="text-[12px] font-medium text-slate-500">Tracked Products</p>
            <p className="mt-1 text-[22px] font-bold text-slate-900 tabular-nums">
              {stats.totalProducts}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <p className="text-[12px] font-medium text-slate-500">Total Stock</p>
            <p className="mt-1 text-[22px] font-bold text-slate-900 tabular-nums">
              {stats.totalUnits}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <p className="text-[12px] font-medium text-slate-500">Low Stock</p>
            <p className="mt-1 text-[22px] font-bold text-amber-600 tabular-nums">
              {stats.lowStockCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <p className="text-[12px] font-medium text-slate-500">Out of Stock</p>
            <p className="mt-1 text-[22px] font-bold text-red-600 tabular-nums">
              {stats.outOfStockCount}
            </p>
          </div>
        </div>

        <AdminModal
          open={Boolean(selectedItem)}
          title={selectedItem ? `Adjust Stock — ${selectedItem.productName}` : "Adjust Stock"}
          subtitle={
            selectedItem
              ? `${selectedItem.productId} · On-hand: ${selectedItem.quantity} · Reserved: ${selectedItem.reservedQty}`
              : undefined
          }
          onClose={() => {
            if (!saving) setSelectedItem(null);
          }}
        >
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-[12px] font-medium text-slate-600">
              Movement Type
              <select
                value={movementType}
                onChange={(e) =>
                  setMovementType(
                    e.target.value as "PURCHASE_IN" | "ADJUSTMENT" | "RETURN_IN"
                  )
                }
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 outline-none focus:border-primary"
              >
                <option value="PURCHASE_IN">Restock / Purchase In (+)</option>
                <option value="ADJUSTMENT">Manual Adjustment (+/-)</option>
                <option value="RETURN_IN">Customer Return In (+)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[12px] font-medium text-slate-600">
              Quantity (use negative to deduct)
              <input
                type="number"
                value={deltaInput}
                onChange={(e) => setDeltaInput(e.target.value)}
                placeholder="e.g. 10 or -2"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 outline-none focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1 text-[12px] font-medium text-slate-600">
              Notes (Optional)
              <input
                type="text"
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="e.g. New stock arrived"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 outline-none focus:border-primary"
              />
            </label>
            <div className="mt-2 flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => setSelectedItem(null)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving || !deltaInput.trim()}
                onClick={() => void handleAdjustStock()}
                className="h-9 rounded-lg bg-primary px-4 text-[13px] font-semibold text-white shadow-xs transition hover:bg-secondary disabled:opacity-50"
              >
                {saving ? "Applying..." : "Apply Stock"}
              </button>
            </div>
          </div>
        </AdminModal>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          {loading ? (
            <table className="w-full border-collapse text-left">
              <tbody>
                <TableSkeleton columns={6} rows={6} />
              </tbody>
            </table>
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
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Product ID</th>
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
                      {item.productId}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-on-surface">
                      {item.productName}
                      <span className="block text-xs font-normal text-on-surface-variant">
                        {item.brandName} · {item.categoryName}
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
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <ActionInfoMenu
                        label={`Actions for ${item.productName}`}
                        items={[
                          {
                            label: "Adjust Stock",
                            tone: "primary",
                            onClick: () => setSelectedItem(item),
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

        {/* Collapsible Recent Stock Movements */}
        <section className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-slate-900">
              Recent Stock Movements ({movements.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowMovements((v) => !v)}
              className="text-[12px] font-semibold text-primary hover:underline"
            >
              {showMovements ? "Hide" : "Show"}
            </button>
          </div>
          {showMovements ? (
            movements.length === 0 ? (
              <p className="mt-2 text-[12px] text-slate-500">
                No stock movements recorded yet.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Product ID</th>
                      <th className="py-2 pr-4">Type</th>
                      <th className="py-2 pr-4">Delta</th>
                      <th className="py-2 pr-4">Balance After</th>
                      <th className="py-2">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {movements.map((m) => (
                      <tr key={m.id}>
                        <td className="py-2 pr-4 font-mono text-primary">{m.productId}</td>
                        <td className="py-2 pr-4 font-semibold">{m.type}</td>
                        <td
                          className={`py-2 pr-4 font-semibold tabular-nums ${
                            m.quantityDelta >= 0 ? "text-emerald-600" : "text-red-600"
                          }`}
                        >
                          {m.quantityDelta >= 0
                            ? `+${m.quantityDelta}`
                            : m.quantityDelta}
                        </td>
                        <td className="py-2 pr-4 tabular-nums">{m.balanceAfter}</td>
                        <td className="py-2 text-slate-500">
                          {m.notes ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : null}
        </section>
      </div>
    </AdminShell>
  );
}
