"use client";

import { FormEvent, useEffect, useState } from "react";
import { AdminShell } from "./AdminShell";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  parentName: string | null;
  sortOrder: number;
  productCount: number;
}

interface BrandRow {
  id: string;
  name: string;
  slug: string;
  isFeatured: boolean;
  productCount: number;
}

export function CategoriesBrandsView() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [brands, setBrands] = useState<BrandRow[]>([]);
  const [catName, setCatName] = useState("");
  const [parentId, setParentId] = useState("");
  const [brandName, setBrandName] = useState("");
  const [isFeaturedBrand, setIsFeaturedBrand] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [loading, setLoading] = useState(true);

  const refreshData = async () => {
    try {
      const [catRes, brandRes] = await Promise.all([
        fetch("/api/admin/categories"),
        fetch("/api/admin/brands"),
      ]);
      const catJson = (await catRes.json()) as { categories?: CategoryRow[] };
      const brandJson = (await brandRes.json()) as { brands?: BrandRow[] };
      setCategories(catJson.categories ?? []);
      setBrands(brandJson.brands ?? []);
    } catch {
      setFeedback({ type: "err", text: "Unable to load categories and brands." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetch("/api/admin/categories"), fetch("/api/admin/brands")])
      .then(async ([catRes, brandRes]) => {
        const catJson = (await catRes.json()) as { categories?: CategoryRow[] };
        const brandJson = (await brandRes.json()) as { brands?: BrandRow[] };
        if (!cancelled) {
          setCategories(catJson.categories ?? []);
          setBrands(brandJson.brands ?? []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFeedback({ type: "err", text: "Unable to load categories and brands." });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: catName,
        parentId: parentId || null,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error ?? "Failed to add category." });
      return;
    }
    setCatName("");
    setParentId("");
    setFeedback({ type: "ok", text: "Category added." });
    await refreshData();
  };

  const handleAddBrand = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/admin/brands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: brandName,
        isFeatured: isFeaturedBrand,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error ?? "Failed to add brand." });
      return;
    }
    setBrandName("");
    setFeedback({ type: "ok", text: "Brand added." });
    await refreshData();
  };

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
            Categories &amp; Brands
          </h1>
          <p className="text-sm text-on-surface-variant">
            Manage dynamic spare part categories, subcategories, and manufacturer brands.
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

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Categories Panel */}
          <section className="flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
            <h2 className="font-display text-lg font-bold text-on-surface">
              Spare Part Categories ({categories.length})
            </h2>
            <form onSubmit={(e) => void handleAddCategory(e)} className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Category name (e.g. OLED Displays)"
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
                />
                <select
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
                >
                  <option value="">Main Category (No Parent)</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      Subcategory of: {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="self-start rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary"
              >
                + Add Category
              </button>
            </form>

            {loading ? (
              <p className="text-xs text-on-surface-variant">Loading categories...</p>
            ) : categories.length === 0 ? (
              <p className="text-xs text-on-surface-variant">
                No categories created yet.
              </p>
            ) : (
              <ul className="divide-y divide-outline-variant">
                {categories.map((c) => (
                  <li key={c.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <span className="font-semibold text-on-surface">{c.name}</span>
                      {c.parentName ? (
                        <span className="ml-2 text-xs text-on-surface-variant">
                          under {c.parentName}
                        </span>
                      ) : null}
                    </div>
                    <span className="rounded-full bg-surface-container-high px-2.5 py-0.5 text-xs font-semibold text-on-surface-variant tabular-nums">
                      {c.productCount} items
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Brands Panel */}
          <section className="flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
            <h2 className="font-display text-lg font-bold text-on-surface">
              Spare Part Brands ({brands.length})
            </h2>
            <form onSubmit={(e) => void handleAddBrand(e)} className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Brand name (e.g. OEM, Foxconn, Sunshine)"
                  className="flex-1 rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
                />
                <label className="flex items-center gap-2 text-xs font-semibold text-on-surface">
                  <input
                    type="checkbox"
                    checked={isFeaturedBrand}
                    onChange={(e) => setIsFeaturedBrand(e.target.checked)}
                    className="rounded border-outline-variant text-primary"
                  />
                  Featured
                </label>
              </div>
              <button
                type="submit"
                className="self-start rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary"
              >
                + Add Brand
              </button>
            </form>

            {loading ? (
              <p className="text-xs text-on-surface-variant">Loading brands...</p>
            ) : brands.length === 0 ? (
              <p className="text-xs text-on-surface-variant">
                No brands created yet.
              </p>
            ) : (
              <ul className="divide-y divide-outline-variant">
                {brands.map((b) => (
                  <li key={b.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-on-surface">{b.name}</span>
                      {b.isFeatured ? (
                        <span className="rounded-full bg-primary-container px-2 py-0.5 text-[10px] font-semibold text-on-primary-container">
                          Featured
                        </span>
                      ) : null}
                    </div>
                    <span className="rounded-full bg-surface-container-high px-2.5 py-0.5 text-xs font-semibold text-on-surface-variant tabular-nums">
                      {b.productCount} items
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
