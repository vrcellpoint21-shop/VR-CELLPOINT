"use client";

import { FormEvent, useEffect, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { ImagePickerField } from "../../../shared/components/media/ImagePickerField";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  parentName: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
}

interface BrandRow {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  isFeatured: boolean;
  isActive: boolean;
  productCount: number;
}

export function CategoriesBrandsView() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [brands, setBrands] = useState<BrandRow[]>([]);
  const [catName, setCatName] = useState("");
  const [catImageUrl, setCatImageUrl] = useState("");
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState("");
  const [editingCatParentId, setEditingCatParentId] = useState("");
  const [editingCatSort, setEditingCatSort] = useState("0");
  const [editingCatActive, setEditingCatActive] = useState(true);
  const [editingCatImage, setEditingCatImage] = useState("");
  const [parentId, setParentId] = useState("");
  const [brandName, setBrandName] = useState("");
  const [brandLogoUrl, setBrandLogoUrl] = useState("");
  const [editingBrandId, setEditingBrandId] = useState<string | null>(null);
  const [editingBrandName, setEditingBrandName] = useState("");
  const [editingBrandFeatured, setEditingBrandFeatured] = useState(true);
  const [editingBrandActive, setEditingBrandActive] = useState(true);
  const [editingBrandLogo, setEditingBrandLogo] = useState("");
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
        imageUrl: catImageUrl.trim() || null,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error ?? "Failed to add category." });
      return;
    }
    setCatName("");
    setCatImageUrl("");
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
        logoUrl: brandLogoUrl.trim() || null,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error ?? "Failed to add brand." });
      return;
    }
    setBrandName("");
    setBrandLogoUrl("");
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
              <ImagePickerField
                value={catImageUrl}
                onChange={setCatImageUrl}
                searchQuery={catName ? `${catName} mobile spare part` : "mobile spare parts"}
                placeholder="Featured category image URL, drag & drop, or upload"
                recommendedText="Recommended: 400 Ã— 400 px (1:1 square, PNG/JPG/WebP, max 512 KB) â€¢ Drag & drop supported"
                maxKb={512}
                onError={(msg) => setFeedback({ type: "err", text: msg })}
              />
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
                  <li key={c.id} className="flex flex-col gap-2 py-2.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        {c.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={c.imageUrl}
                            alt={c.name}
                            className="h-9 w-9 rounded-lg border border-outline-variant object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-dashed border-outline-variant bg-surface-container-low text-[10px] font-semibold text-on-surface-variant">
                            No Img
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-on-surface">{c.name}</span>
                            {!c.isActive ? (
                              <span className="rounded-full bg-error-container px-2 py-0.5 text-[10px] font-semibold text-on-error-container">
                                Disabled
                              </span>
                            ) : null}
                          </div>
                          {c.parentName ? (
                            <span className="text-xs text-on-surface-variant">
                              under {c.parentName}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatId(editingCatId === c.id ? null : c.id);
                            setEditingCatName(c.name);
                            setEditingCatParentId(c.parentId ?? "");
                            setEditingCatSort(String(c.sortOrder ?? 0));
                            setEditingCatActive(c.isActive);
                            setEditingCatImage(c.imageUrl ?? "");
                          }}
                          className="rounded-md border border-outline-variant px-2 py-1 text-[11px] font-semibold text-on-surface hover:border-primary"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch(
                              `/api/admin/categories?id=${encodeURIComponent(c.id)}`,
                              { method: "DELETE" }
                            );
                            if (res.ok) {
                              setFeedback({ type: "ok", text: `Removed category ${c.name}.` });
                              await refreshData();
                            }
                          }}
                          className="rounded-md border border-error/30 px-2 py-1 text-[11px] font-semibold text-error hover:bg-error-container/30"
                        >
                          Delete
                        </button>
                        <span className="rounded-full bg-surface-container-high px-2.5 py-0.5 text-xs font-semibold text-on-surface-variant tabular-nums">
                          {c.productCount} items
                        </span>
                      </div>
                    </div>
                    {editingCatId === c.id && (
                      <div className="flex flex-col gap-2 pl-11">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <input
                            type="text"
                            value={editingCatName}
                            onChange={(e) => setEditingCatName(e.target.value)}
                            placeholder="Category name"
                            className="rounded-lg border border-outline-variant bg-surface px-2.5 py-1.5 text-xs"
                          />
                          <select
                            value={editingCatParentId}
                            onChange={(e) => setEditingCatParentId(e.target.value)}
                            className="rounded-lg border border-outline-variant bg-surface px-2.5 py-1.5 text-xs"
                          >
                            <option value="">Main Category</option>
                            {categories
                              .filter((other) => other.id !== c.id)
                              .map((other) => (
                                <option key={other.id} value={other.id}>
                                  Sub of: {other.name}
                                </option>
                              ))}
                          </select>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              value={editingCatSort}
                              onChange={(e) => setEditingCatSort(e.target.value)}
                              placeholder="Order"
                              className="w-20 rounded-lg border border-outline-variant bg-surface px-2 py-1.5 text-xs"
                            />
                            <label className="flex items-center gap-1.5 text-xs font-semibold">
                              <input
                                type="checkbox"
                                checked={editingCatActive}
                                onChange={(e) => setEditingCatActive(e.target.checked)}
                              />
                              Active
                            </label>
                          </div>
                        </div>
                        <ImagePickerField
                          compact
                          value={editingCatImage}
                          onChange={setEditingCatImage}
                          searchQuery={`${editingCatName || c.name} mobile spare part`}
                          placeholder={`Paste URL or drag & drop image for ${c.name}...`}
                          maxKb={512}
                          onError={(msg) => setFeedback({ type: "err", text: msg })}
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingCatId(null)}
                            className="rounded-lg border border-outline-variant px-3 py-1.5 text-[11px] font-semibold text-on-surface"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch("/api/admin/categories", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  id: c.id,
                                  name: editingCatName.trim() || c.name,
                                  parentId: editingCatParentId || null,
                                  sortOrder: Number(editingCatSort) || 0,
                                  isActive: editingCatActive,
                                  imageUrl: editingCatImage.trim() || null,
                                }),
                              });
                              if (res.ok) {
                                setEditingCatId(null);
                                setFeedback({ type: "ok", text: `Updated ${editingCatName || c.name}.` });
                                await refreshData();
                              }
                            }}
                            className="rounded-lg bg-primary px-3 py-1.5 text-[11px] font-semibold text-on-primary"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    )}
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
              <ImagePickerField
                value={brandLogoUrl}
                onChange={setBrandLogoUrl}
                searchQuery={brandName ? `${brandName} logo` : "mobile brand logo"}
                placeholder="Brand logo URL, drag & drop, or upload"
                recommendedText="Recommended: 200 Ã— 200 px (1:1 square, PNG/JPG/WebP, max 512 KB) â€¢ Drag & drop supported"
                maxKb={512}
                onError={(msg) => setFeedback({ type: "err", text: msg })}
              />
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
                  <li key={b.id} className="flex flex-col gap-2 py-2.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        {b.logoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={b.logoUrl}
                            alt={b.name}
                            className="h-9 w-9 rounded-lg border border-outline-variant bg-surface object-contain p-0.5"
                          />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-dashed border-outline-variant bg-surface-container-low text-[10px] font-semibold text-on-surface-variant">
                            No Img
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-on-surface">{b.name}</span>
                          {b.isFeatured ? (
                            <span className="rounded-full bg-primary-container px-2 py-0.5 text-[10px] font-semibold text-on-primary-container">
                              Featured
                            </span>
                          ) : null}
                          {!b.isActive ? (
                            <span className="rounded-full bg-error-container px-2 py-0.5 text-[10px] font-semibold text-on-error-container">
                              Disabled
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBrandId(editingBrandId === b.id ? null : b.id);
                            setEditingBrandName(b.name);
                            setEditingBrandFeatured(b.isFeatured);
                            setEditingBrandActive(b.isActive);
                            setEditingBrandLogo(b.logoUrl ?? "");
                          }}
                          className="rounded-md border border-outline-variant px-2 py-1 text-[11px] font-semibold text-on-surface hover:border-primary"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch(
                              `/api/admin/brands?id=${encodeURIComponent(b.id)}`,
                              { method: "DELETE" }
                            );
                            if (res.ok) {
                              setFeedback({ type: "ok", text: `Removed brand ${b.name}.` });
                              await refreshData();
                            }
                          }}
                          className="rounded-md border border-error/30 px-2 py-1 text-[11px] font-semibold text-error hover:bg-error-container/30"
                        >
                          Delete
                        </button>
                        <span className="rounded-full bg-surface-container-high px-2.5 py-0.5 text-xs font-semibold text-on-surface-variant tabular-nums">
                          {b.productCount} items
                        </span>
                      </div>
                    </div>
                    {editingBrandId === b.id && (
                      <div className="flex flex-col gap-2 pl-11">
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={editingBrandName}
                            onChange={(e) => setEditingBrandName(e.target.value)}
                            placeholder="Brand name"
                            className="flex-1 rounded-lg border border-outline-variant bg-surface px-2.5 py-1.5 text-xs"
                          />
                          <label className="flex items-center gap-1.5 text-xs font-semibold">
                            <input
                              type="checkbox"
                              checked={editingBrandFeatured}
                              onChange={(e) => setEditingBrandFeatured(e.target.checked)}
                            />
                            Featured
                          </label>
                          <label className="flex items-center gap-1.5 text-xs font-semibold">
                            <input
                              type="checkbox"
                              checked={editingBrandActive}
                              onChange={(e) => setEditingBrandActive(e.target.checked)}
                            />
                            Active
                          </label>
                        </div>
                        <ImagePickerField
                          compact
                          value={editingBrandLogo}
                          onChange={setEditingBrandLogo}
                          searchQuery={`${editingBrandName || b.name} logo`}
                          placeholder={`Paste URL or drag & drop logo for ${b.name}...`}
                          maxKb={512}
                          onError={(msg) => setFeedback({ type: "err", text: msg })}
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingBrandId(null)}
                            className="rounded-lg border border-outline-variant px-3 py-1.5 text-[11px] font-semibold text-on-surface"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch("/api/admin/brands", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  id: b.id,
                                  name: editingBrandName.trim() || b.name,
                                  isFeatured: editingBrandFeatured,
                                  isActive: editingBrandActive,
                                  logoUrl: editingBrandLogo.trim() || null,
                                }),
                              });
                              if (res.ok) {
                                setEditingBrandId(null);
                                setFeedback({ type: "ok", text: `Updated brand ${editingBrandName || b.name}.` });
                                await refreshData();
                              }
                            }}
                            className="rounded-lg bg-primary px-3 py-1.5 text-[11px] font-semibold text-on-primary"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    )}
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
