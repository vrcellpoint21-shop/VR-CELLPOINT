"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { ActionInfoMenu } from "../../../shared/components/ui/ActionInfoMenu";
import { AdminPageHeader } from "../../../shared/components/ui/AdminPageHeader";
import { AdminToast } from "../../../shared/components/ui/AdminToast";
import { TableSkeleton } from "../../../shared/components/ui/TableSkeleton";
import { formatINR } from "@/features/catalog/services/pricing";
import { ProductQuickViewDrawer } from "./ProductQuickViewDrawer";

interface ProductRow {
  id: string;
  name: string;
  categoryName: string;
  brandName: string;
  retailPrice: number;
  wholesalePrice: number;
  stockQty: number;
  lowStockThreshold: number;
  isActive?: boolean;
  compatibleModels: string[];
}

interface SelectOption {
  id: string;
  name: string;
}

export function ProductsView() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<SelectOption[]>([]);
  const [brands, setBrands] = useState<SelectOption[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [brandFilter, setBrandFilter] = useState("");
  const [stockFilter, setStockFilter] = useState<
    "ALL" | "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK"
  >("ALL");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [viewProductId, setViewProductId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [retailPrice, setRetailPrice] = useState("");
  const [wholesalePrice, setWholesalePrice] = useState("");
  const [initialStock, setInitialStock] = useState("10");

  const loadAll = async () => {
    const [pRes, cRes, bRes] = await Promise.all([
      fetch("/api/admin/products"),
      fetch("/api/admin/categories"),
      fetch("/api/admin/brands"),
    ]);
    const pJson = (await pRes.json()) as { products?: ProductRow[] };
    const cJson = (await cRes.json()) as { categories?: SelectOption[] };
    const bJson = (await bRes.json()) as { brands?: SelectOption[] };
    setProducts(pJson.products ?? []);
    setCategories(cJson.categories ?? []);
    setBrands(bJson.brands ?? []);
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/admin/products"),
      fetch("/api/admin/categories"),
      fetch("/api/admin/brands"),
    ])
      .then(async ([pRes, cRes, bRes]) => {
        const pJson = (await pRes.json()) as { products?: ProductRow[] };
        const cJson = (await cRes.json()) as { categories?: SelectOption[] };
        const bJson = (await bRes.json()) as { brands?: SelectOption[] };
        if (!cancelled) {
          setProducts(pJson.products ?? []);
          setCategories(cJson.categories ?? []);
          setBrands(bJson.brands ?? []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFeedback({ type: "err", text: "Unable to load products catalog." });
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
    return products.filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q);
      const matchCat = !categoryFilter || p.categoryName === categoryFilter;
      const matchBrand = !brandFilter || p.brandName === brandFilter;
      const matchStock =
        stockFilter === "ALL" ||
        (stockFilter === "OUT_OF_STOCK" && p.stockQty <= 0) ||
        (stockFilter === "LOW_STOCK" &&
          p.stockQty > 0 &&
          p.stockQty <= p.lowStockThreshold) ||
        (stockFilter === "IN_STOCK" && p.stockQty > p.lowStockThreshold);
      return matchSearch && matchCat && matchBrand && matchStock;
    });
  }, [products, searchQuery, categoryFilter, brandFilter, stockFilter]);

  const handleCreateProduct = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          categoryId,
          brandId,
          retailPrice: Number(retailPrice),
          wholesalePrice: Number(wholesalePrice),
          initialStock: Number(initialStock),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Failed to create product." });
        return;
      }
      setName("");
      setRetailPrice("");
      setWholesalePrice("");
      setInitialStock("10");
      setShowForm(false);
      setFeedback({ type: "ok", text: "Product created with initial inventory." });
      await loadAll();
    } catch {
      setFeedback({ type: "err", text: "Network error creating product." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <div className="flex flex-col gap-5">
        <AdminPageHeader
          title="Products Catalog"
          subtitle="Manage spare parts Product IDs, B2C retail & B2B wholesale pricing, and stock."
          actions={
            <Link
              href="/products/new"
              className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-[13px] font-semibold text-white shadow-xs transition hover:bg-secondary active:scale-[0.98]"
            >
              + Add Product
            </Link>
          }
        />

        <AdminToast feedback={feedback} onDismiss={() => setFeedback(null)} />

        {showForm ? (
          <form
            onSubmit={(e) => void handleCreateProduct(e)}
            className="rounded-xl border border-primary/30 bg-surface p-5 shadow-sm flex flex-col gap-4"
          >
            <h2 className="font-display text-base font-bold text-on-surface">
              New Mobile Spare Part
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                Product Name
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. iPhone 14 Pro OLED Display"
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                Category
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                Brand
                <select
                  required
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                >
                  <option value="">Select Brand</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                Retail Price (₹)
                <input
                  type="number"
                  required
                  min={1}
                  value={retailPrice}
                  onChange={(e) => setRetailPrice(e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                Wholesale Price (₹)
                <input
                  type="number"
                  required
                  min={1}
                  value={wholesalePrice}
                  onChange={(e) => setWholesalePrice(e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                Initial Stock Qty
                <input
                  type="number"
                  required
                  min={0}
                  value={initialStock}
                  onChange={(e) => setInitialStock(e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                />
              </label>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-primary px-5 py-2 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-60"
              >
                {saving ? "Saving..." : "Create Product"}
              </button>
            </div>
          </form>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-outline-variant bg-surface p-3.5 shadow-sm">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 text-xs font-medium text-on-surface"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            aria-label="Filter by brand"
            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 text-xs font-medium text-on-surface"
          >
            <option value="">All Brands</option>
            {brands.map((b) => (
              <option key={b.id} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            value={stockFilter}
            onChange={(e) =>
              setStockFilter(
                e.target.value as "ALL" | "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK"
              )
            }
            aria-label="Filter by stock status"
            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 text-xs font-medium text-on-surface"
          >
            <option value="ALL">All Stock Status</option>
            <option value="IN_STOCK">In Stock</option>
            <option value="LOW_STOCK">Low Stock</option>
            <option value="OUT_OF_STOCK">Out of Stock</option>
          </select>
          {(categoryFilter || brandFilter || stockFilter !== "ALL") ? (
            <button
              type="button"
              onClick={() => {
                setCategoryFilter("");
                setBrandFilter("");
                setStockFilter("ALL");
              }}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Reset Filters
            </button>
          ) : null}
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          {loading ? (
            <table className="w-full border-collapse text-left">
              <tbody>
                <TableSkeleton columns={7} rows={6} />
              </tbody>
            </table>
          ) : filteredProducts.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-on-surface">
                No products in catalog yet
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                Create a category and brand first, then click &ldquo;+ Add Product&rdquo; to publish spare parts.
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Product ID</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Product</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Category</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Retail</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Wholesale</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Stock</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-on-surface-variant">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3 font-mono text-xs text-primary whitespace-nowrap">
                      <Link href={`/products/${p.id}`} className="hover:underline">
                        {p.id}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-on-surface">
                      <Link href={`/products/${p.id}`} className="hover:text-primary">
                        {p.name}
                      </Link>
                      <span className="block text-xs font-normal text-on-surface-variant">
                        {p.brandName}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-on-surface-variant">
                      {p.categoryName}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-on-surface tabular-nums">
                      {formatINR(p.retailPrice)}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-primary tabular-nums">
                      {formatINR(p.wholesalePrice)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold tabular-nums ${
                          p.stockQty <= p.lowStockThreshold
                            ? "bg-warning-container text-on-warning-container"
                            : "bg-success-container text-on-success-container"
                        }`}
                      >
                        {p.stockQty} units
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap text-xs font-semibold">
                      <ActionInfoMenu
                        label={`Actions for ${p.name}`}
                        items={[
                          {
                            label: "View",
                            tone: "primary",
                            onClick: () => setViewProductId(p.id),
                          },
                          {
                            label: "Edit",
                            href: `/products/${p.id}/edit`,
                          },
                          {
                            label:
                              togglingId === p.id
                                ? "Updating..."
                                : p.isActive === false
                                  ? "Activate"
                                  : "Deactivate",
                            disabled: togglingId === p.id,
                            onClick: async () => {
                              const nextActive = p.isActive === false;
                              setTogglingId(p.id);
                              setFeedback(null);
                              try {
                                const res = await fetch(
                                  `/api/admin/products/${encodeURIComponent(p.id)}`,
                                  {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ isActive: nextActive }),
                                  }
                                );
                                const json = (await res.json().catch(() => ({}))) as {
                                  error?: string;
                                };
                                if (!res.ok) {
                                  setFeedback({
                                    type: "err",
                                    text: json.error ?? `Unable to update ${p.name}.`,
                                  });
                                  return;
                                }
                                setProducts((prev) =>
                                  prev.map((item) =>
                                    item.id === p.id ? { ...item, isActive: nextActive } : item
                                  )
                                );
                                setFeedback({
                                  type: "ok",
                                  text: `"${p.name}" ${nextActive ? "activated" : "deactivated"}.`,
                                });
                              } catch {
                                setFeedback({
                                  type: "err",
                                  text: "Network error updating product status.",
                                });
                              } finally {
                                setTogglingId(null);
                              }
                            },
                          },
                          {
                            label: deletingId === p.id ? "Deleting..." : "Delete",
                            tone: "danger",
                            dividerBefore: true,
                            disabled: deletingId === p.id,
                            onClick: async () => {
                              if (!window.confirm(`Delete product "${p.name}"?`)) return;
                              setDeletingId(p.id);
                              setFeedback(null);
                              try {
                                const res = await fetch(
                                  `/api/admin/products/${encodeURIComponent(p.id)}`,
                                  { method: "DELETE" }
                                );
                                const json = (await res.json().catch(() => ({}))) as {
                                  error?: string;
                                  archived?: boolean;
                                };
                                if (!res.ok) {
                                  setFeedback({
                                    type: "err",
                                    text: json.error ?? `Unable to delete ${p.name}.`,
                                  });
                                  return;
                                }
                                if (viewProductId === p.id) {
                                  setViewProductId(null);
                                }
                                setProducts((prev) =>
                                  prev.filter((item) => item.id !== p.id)
                                );
                                setFeedback({
                                  type: "ok",
                                  text: json.archived
                                    ? `Archived "${p.name}" (linked to past orders).`
                                    : `Deleted "${p.name}".`,
                                });
                              } catch {
                                setFeedback({
                                  type: "err",
                                  text: "Network error deleting product.",
                                });
                              } finally {
                                setDeletingId(null);
                              }
                            },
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

      <ProductQuickViewDrawer
        productId={viewProductId}
        onClose={() => setViewProductId(null)}
      />
    </AdminShell>
  );
}
