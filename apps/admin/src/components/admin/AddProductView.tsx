"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { AdminShell } from "./AdminShell";

interface SelectOption {
  id: string;
  name: string;
}

export function AddProductView() {
  const router = useRouter();
  const [categories, setCategories] = useState<SelectOption[]>([]);
  const [brands, setBrands] = useState<SelectOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [retailPrice, setRetailPrice] = useState("");
  const [wholesalePrice, setWholesalePrice] = useState("");
  const [initialStock, setInitialStock] = useState("10");

  const [compatibleModels, setCompatibleModels] = useState<string[]>([
    "iPhone 15 Pro Max",
    "Galaxy S24 Ultra",
  ]);
  const [modelInput, setModelInput] = useState("");

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    Promise.all([fetch("/api/admin/categories"), fetch("/api/admin/brands")])
      .then(async ([cRes, bRes]) => {
        const cJson = (await cRes.json()) as { categories?: SelectOption[] };
        const bJson = (await bRes.json()) as { brands?: SelectOption[] };
        const cats = cJson.categories ?? [];
        const brs = bJson.brands ?? [];
        setCategories(cats);
        setBrands(brs);
        if (cats[0]) setCategoryId(cats[0].id);
        if (brs[0]) setBrandId(brs[0].id);
      })
      .catch(() => {
        setFeedback({
          type: "err",
          text: "Unable to load categories and brands.",
        });
      })
      .finally(() => setLoadingOptions(false));
  }, []);

  const retailNum = Number(retailPrice);
  const wholesaleNum = Number(wholesalePrice);
  const b2bDiscountPct =
    retailNum > 0 && wholesaleNum > 0 && wholesaleNum < retailNum
      ? Math.round(((retailNum - wholesaleNum) / retailNum) * 100)
      : null;

  const handleAddModel = () => {
    const trimmed = modelInput.trim();
    if (!trimmed) return;
    if (!compatibleModels.includes(trimmed)) {
      setCompatibleModels((prev) => [...prev, trimmed]);
    }
    setModelInput("");
  };

  const handleRemoveModel = (model: string) => {
    setCompatibleModels((prev) => prev.filter((m) => m !== model));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!name.trim() || !sku.trim() || !categoryId || !brandId) {
      setFeedback({
        type: "err",
        text: "Please complete all required Basic Information fields.",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          sku: sku.trim(),
          categoryId,
          brandId,
          retailPrice: Number(retailPrice),
          wholesalePrice: Number(wholesalePrice),
          initialStock: Number(initialStock),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error ?? "Failed to create product.",
        });
        return;
      }
      setFeedback({
        type: "ok",
        text: "Product created with initial inventory. Redirecting...",
      });
      router.push("/products");
      router.refresh();
    } catch {
      setFeedback({ type: "err", text: "Network error creating product." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-on-surface-variant">
              <Link href="/products" className="hover:text-primary">
                Products
              </Link>
              <span>/</span>
              <span className="text-on-surface">Add Product</span>
            </div>
            <h1 className="mt-1 font-display text-[28px] font-bold leading-tight text-on-surface">
              Add New Product
            </h1>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Configure SKU details, B2C retail &amp; B2B wholesale pricing, and
              initial warehouse stock.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/products"
              className="rounded-lg border border-outline-variant bg-surface px-4 py-2 text-xs font-semibold text-on-surface hover:border-primary"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving || loadingOptions}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Product"}
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`rounded-lg border px-4 py-3 text-xs font-medium ${
              feedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <section className="rounded-xl border border-outline-variant bg-surface p-5">
              <h2 className="text-sm font-bold text-on-surface">
                Basic Information
              </h2>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                Core catalog identifiers and taxonomy assignment.
              </p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="product-name"
                    className="mb-1.5 block text-xs font-semibold text-on-surface"
                  >
                    Product Name *
                  </label>
                  <input
                    id="product-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. iPhone 15 Pro Max OLED Display Assembly"
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="product-sku"
                    className="mb-1.5 block text-xs font-semibold text-on-surface"
                  >
                    SKU *
                  </label>
                  <input
                    id="product-sku"
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="e.g. VR-IP15PM-OLED"
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-xs text-on-surface outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="product-category"
                    className="mb-1.5 block text-xs font-semibold text-on-surface"
                  >
                    Category *
                  </label>
                  <select
                    id="product-category"
                    required
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    disabled={loadingOptions}
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
                  >
                    {categories.length === 0 ? (
                      <option value="">No categories available</option>
                    ) : (
                      categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="product-brand"
                    className="mb-1.5 block text-xs font-semibold text-on-surface"
                  >
                    Brand *
                  </label>
                  <select
                    id="product-brand"
                    required
                    value={brandId}
                    onChange={(e) => setBrandId(e.target.value)}
                    disabled={loadingOptions}
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
                  >
                    {brands.length === 0 ? (
                      <option value="">No brands available</option>
                    ) : (
                      brands.map((brand) => (
                        <option key={brand.id} value={brand.id}>
                          {brand.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-outline-variant bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-on-surface">
                    B2C &amp; B2B Pricing &amp; Inventory
                  </h2>
                  <p className="mt-0.5 text-xs text-on-surface-variant">
                    Set retail customer price, business partner rate, and
                    opening stock.
                  </p>
                </div>
                {b2bDiscountPct !== null && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    B2B Margin: {b2bDiscountPct}% off retail
                  </span>
                )}
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="retail-price"
                    className="mb-1.5 block text-xs font-semibold text-on-surface"
                  >
                    Retail Price (₹) *
                  </label>
                  <input
                    id="retail-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={retailPrice}
                    onChange={(e) => setRetailPrice(e.target.value)}
                    placeholder="4999"
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="wholesale-price"
                    className="mb-1.5 block text-xs font-semibold text-on-surface"
                  >
                    Wholesale Price (₹) *
                  </label>
                  <input
                    id="wholesale-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={wholesalePrice}
                    onChange={(e) => setWholesalePrice(e.target.value)}
                    placeholder="3850"
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="initial-stock"
                    className="mb-1.5 block text-xs font-semibold text-on-surface"
                  >
                    Initial Stock Qty *
                  </label>
                  <input
                    id="initial-stock"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={initialStock}
                    onChange={(e) => setInitialStock(e.target.value)}
                    placeholder="10"
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
                  />
                </div>
              </div>
            </section>
          </div>

          <div className="space-y-6">
            <section className="rounded-xl border border-outline-variant bg-surface p-5">
              <h2 className="text-sm font-bold text-on-surface">
                Compatible Models
              </h2>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                Tag supported device models for technician and partner search.
              </p>

              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={modelInput}
                  onChange={(e) => setModelInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddModel();
                    }
                  }}
                  placeholder="Add device model..."
                  className="flex-1 rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={handleAddModel}
                  className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs font-semibold text-on-surface hover:border-primary"
                >
                  Add
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {compatibleModels.map((model) => (
                  <span
                    key={model}
                    className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low px-2.5 py-1 text-[11px] font-medium text-on-surface"
                  >
                    {model}
                    <button
                      type="button"
                      onClick={() => handleRemoveModel(model)}
                      className="text-on-surface-variant hover:text-rose-600"
                      aria-label={`Remove ${model}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-outline-variant bg-surface-container-low p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Catalog Summary
              </h3>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-on-surface-variant">SKU</dt>
                  <dd className="font-mono font-semibold text-on-surface">
                    {sku.trim() || "—"}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-on-surface-variant">Retail (B2C)</dt>
                  <dd className="font-semibold text-on-surface">
                    {retailPrice ? `₹${retailPrice}` : "—"}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-on-surface-variant">Wholesale (B2B)</dt>
                  <dd className="font-semibold text-on-surface">
                    {wholesalePrice ? `₹${wholesalePrice}` : "—"}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-on-surface-variant">Opening Stock</dt>
                  <dd className="font-semibold text-on-surface">
                    {initialStock || "0"} units
                  </dd>
                </div>
              </dl>
            </section>
          </div>
        </div>
      </form>
    </AdminShell>
  );
}
