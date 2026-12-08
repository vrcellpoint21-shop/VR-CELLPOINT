"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { AdminShell } from "./AdminShell";

interface SelectOption {
  id: string;
  name: string;
}

interface MobileModelOption {
  id: string;
  label: string;
}

interface EditableProduct {
  name: string;
  sku: string;
  description: string;
  categoryId: string;
  brandId: string;
  retailPrice: string;
  wholesalePrice: string;
  mrp: string;
  taxRate: string;
  minOrderQtyB2B: string;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isFeatured: boolean;
  isActive: boolean;
  compatibleModelIds: string[];
  specifications: { key: string; value: string }[];
}

const EMPTY: EditableProduct = {
  name: "",
  sku: "",
  description: "",
  categoryId: "",
  brandId: "",
  retailPrice: "",
  wholesalePrice: "",
  mrp: "",
  taxRate: "18",
  minOrderQtyB2B: "1",
  isBestSeller: false,
  isNewArrival: false,
  isFeatured: false,
  isActive: true,
  compatibleModelIds: [],
  specifications: [],
};

export function ProductEditView() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const router = useRouter();

  const [form, setForm] = useState<EditableProduct>(EMPTY);
  const [categories, setCategories] = useState<SelectOption[]>([]);
  const [brands, setBrands] = useState<SelectOption[]>([]);
  const [models, setModels] = useState<MobileModelOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [specKey, setSpecKey] = useState("");
  const [specValue, setSpecValue] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    Promise.all([
      fetch(`/api/admin/products/${id}`).then((r) => r.json()),
      fetch("/api/admin/categories").then((r) => r.json()),
      fetch("/api/admin/brands").then((r) => r.json()),
      fetch("/api/admin/models").then((r) => r.json()),
    ])
      .then(
        async ([
          productJson,
          catJson,
          brandJson,
          modelJson,
        ]) => {
          if (cancelled) return;
          const p = productJson.product;
          const specObj = (p.specifications ?? {}) as Record<string, string>;
          setForm({
            name: p.name,
            sku: p.sku,
            description: p.description ?? "",
            categoryId: p.categoryId,
            brandId: p.brandId,
            retailPrice: String(p.retailPrice),
            wholesalePrice: String(p.wholesalePrice),
            mrp: p.mrp ? String(p.mrp) : "",
            taxRate: String(p.taxRate),
            minOrderQtyB2B: String(p.minOrderQtyB2B),
            isBestSeller: p.isBestSeller,
            isNewArrival: p.isNewArrival,
            isFeatured: p.isFeatured,
            isActive: p.isActive,
            compatibleModelIds: p.compatibility.map((c: { modelId: string }) => c.modelId),
            specifications: Object.entries(specObj).map(([key, value]) => ({
              key,
              value: String(value),
            })),
          });
          setCategories(catJson.categories ?? []);
          setBrands(brandJson.brands ?? []);
          const flatModels = (
            modelJson.mobileBrands ?? []
          ).flatMap(
            (b: {
              name: string;
              models?: Array<{ id: string; name: string; modelCode?: string }>;
            }) =>
              (b.models ?? []).map((m) => ({
                id: m.id,
                label: `${b.name} ${m.name}${m.modelCode ? ` (${m.modelCode})` : ""}`,
              }))
          );
          setModels(
            flatModels.length > 0
              ? flatModels
              : (modelJson.models ?? []).map(
                  (m: { id: string; brandName: string; name: string; code?: string }) => ({
                    id: m.id,
                    label: `${m.brandName} ${m.name}${m.code ? ` (${m.code})` : ""}`,
                  })
                )
          );
        }
      )
      .catch(() =>
        setFeedback({ type: "err", text: "Unable to load the product." })
      )
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [id]);

  const addSpec = () => {
    const k = specKey.trim();
    const v = specValue.trim();
    if (!k || !v) return;
    setForm((f) => ({
      ...f,
      specifications: [...f.specifications.filter((s) => s.key !== k), { key: k, value: v }],
    }));
    setSpecKey("");
    setSpecValue("");
  };

  const removeSpec = (key: string) =>
    setForm((f) => ({
      ...f,
      specifications: f.specifications.filter((s) => s.key !== key),
    }));

  const getSpecVal = (key: string) =>
    form.specifications.find((s) => s.key === key)?.value ?? "";

  const setSpecVal = (key: string, value: string) =>
    setForm((f) => ({
      ...f,
      specifications: value.trim()
        ? [...f.specifications.filter((s) => s.key !== key), { key, value }]
        : f.specifications.filter((s) => s.key !== key),
    }));

  const toggleModel = (modelId: string) =>
    setForm((f) => ({
      ...f,
      compatibleModelIds: f.compatibleModelIds.includes(modelId)
        ? f.compatibleModelIds.filter((m) => m !== modelId)
        : [...f.compatibleModelIds, modelId],
    }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const specs: Record<string, string> = {};
      form.specifications.forEach((s) => {
        if (s.key.trim()) specs[s.key.trim()] = s.value.trim();
      });

      const res = await fetch(`/api/admin/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          sku: form.sku,
          description: form.description || null,
          categoryId: form.categoryId,
          brandId: form.brandId,
          retailPrice: Number(form.retailPrice),
          wholesalePrice: Number(form.wholesalePrice),
          mrp: form.mrp ? Number(form.mrp) : null,
          taxRate: Number(form.taxRate),
          minOrderQtyB2B: Number(form.minOrderQtyB2B),
          isBestSeller: form.isBestSeller,
          isNewArrival: form.isNewArrival,
          isFeatured: form.isFeatured,
          isActive: form.isActive,
          specifications: Object.keys(specs).length > 0 ? specs : null,
          compatibleModelIds: form.compatibleModelIds,
        }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setFeedback({ type: "err", text: json?.error ?? "Failed to update product." });
        return;
      }
      setFeedback({ type: "ok", text: "Product updated. Redirecting..." });
      setTimeout(() => router.push(`/products/${id}`), 600);
    } catch {
      setFeedback({ type: "err", text: "Network error updating product." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AdminShell>
        <p className="p-8 text-center text-sm text-on-surface-variant">Loading product...</p>
      </AdminShell>
    );
  }

  const inputCls =
    "w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary";

  return (
    <AdminShell>
      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-on-surface-variant">
              <Link href="/products" className="hover:text-primary">Products</Link>
              <span>/</span>
              <Link href={`/products/${id}`} className="hover:text-primary">
                {form.sku || "Product"}
              </Link>
              <span>/</span>
              <span className="text-on-surface">Edit</span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-on-surface">
              Edit Product
            </h1>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Update catalog details, pricing, specifications, and device compatibility.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href={`/products/${id}`}
              className="rounded-lg border border-outline-variant bg-surface px-4 py-2 text-xs font-semibold text-on-surface hover:border-primary"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Changes"}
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

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-6 lg:col-span-2">
            {/* Basic info */}
            <section className="rounded-xl border border-outline-variant bg-surface p-5">
              <h2 className="text-sm font-bold text-on-surface">Basic Information</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                    Product Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                    SKU *
                  </label>
                  <input
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                    Category *
                  </label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className={inputCls}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                    Brand *
                  </label>
                  <select
                    required
                    value={form.brandId}
                    onChange={(e) => setForm({ ...form, brandId: e.target.value })}
                    className={inputCls}
                  >
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                    MRP
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.mrp}
                    onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                    placeholder="Optional list price"
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Marketing description shown to customers"
                    className={inputCls}
                  />
                </div>
              </div>
            </section>

            {/* Pricing */}
            <section className="rounded-xl border border-outline-variant bg-surface p-5">
              <h2 className="text-sm font-bold text-on-surface">Pricing & Tax</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                    Retail Price (B2C) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.retailPrice}
                    onChange={(e) => setForm({ ...form, retailPrice: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                    Wholesale Price (B2B) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.wholesalePrice}
                    onChange={(e) => setForm({ ...form, wholesalePrice: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                    GST Rate (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="28"
                    step="0.5"
                    value={form.taxRate}
                    onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                    B2B Minimum Order Qty
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.minOrderQtyB2B}
                    onChange={(e) => setForm({ ...form, minOrderQtyB2B: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
            </section>

            {/* Mobile Spare Part Highlights & Offers */}
            <section className="rounded-xl border border-outline-variant bg-surface p-5">
              <h2 className="text-sm font-bold text-on-surface">
                Mobile Spare Part Highlights &amp; Offers
              </h2>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                Displayed on Flipkart-style search cards in the mobile app.
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                    Quality / Grade Badge
                  </label>
                  <input
                    value={getSpecVal("qualityGrade")}
                    onChange={(e) => setSpecVal("qualityGrade", e.target.value)}
                    placeholder="e.g. Original OEM, Service Pack, OLED AAA+"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                    Card Highlight Tag
                  </label>
                  <input
                    value={getSpecVal("badgeText")}
                    onChange={(e) => setSpecVal("badgeText", e.target.value)}
                    placeholder="e.g. Bestseller, Top Discount"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                    Warranty Info
                  </label>
                  <input
                    value={getSpecVal("warrantyText")}
                    onChange={(e) => setSpecVal("warrantyText", e.target.value)}
                    placeholder="e.g. 6 Months Replacement Warranty"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                    Delivery Estimate
                  </label>
                  <input
                    value={getSpecVal("deliveryText")}
                    onChange={(e) => setSpecVal("deliveryText", e.target.value)}
                    placeholder="e.g. Get it by Tomorrow, Same Day Dispatch"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                    Special Offer Text
                  </label>
                  <input
                    value={getSpecVal("offerText")}
                    onChange={(e) => setSpecVal("offerText", e.target.value)}
                    placeholder="e.g. Bulk Offer Available, Extra 5% Off"
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                      Rating
                    </label>
                    <input
                      value={getSpecVal("rating")}
                      onChange={(e) => setSpecVal("rating", e.target.value)}
                      placeholder="4.6"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-on-surface">
                      Reviews Count
                    </label>
                    <input
                      value={getSpecVal("reviewCount")}
                      onChange={(e) => setSpecVal("reviewCount", e.target.value)}
                      placeholder="120+"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Specifications */}
            <section className="rounded-xl border border-outline-variant bg-surface p-5">
              <h2 className="text-sm font-bold text-on-surface">Specifications</h2>
              <div className="mt-4 flex flex-col gap-3">
                {form.specifications.map((s) => (
                  <div
                    key={s.key}
                    className="flex items-center justify-between rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-on-surface">{s.key}</span>
                    <span className="flex items-center gap-3">
                      <span className="text-on-surface-variant">{s.value}</span>
                      <button
                        type="button"
                        onClick={() => removeSpec(s.key)}
                        className="font-semibold text-error hover:underline"
                      >
                        Remove
                      </button>
                    </span>
                  </div>
                ))}
                <div className="grid gap-2 sm:grid-cols-3">
                  <input
                    value={specKey}
                    onChange={(e) => setSpecKey(e.target.value)}
                    placeholder="Spec name (e.g. Warranty)"
                    className={inputCls}
                  />
                  <input
                    value={specValue}
                    onChange={(e) => setSpecValue(e.target.value)}
                    placeholder="Value (e.g. 6 months)"
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={addSpec}
                    className="rounded-lg border border-primary px-3 py-2 text-xs font-semibold text-primary hover:bg-primary-container"
                  >
                    + Add Spec
                  </button>
                </div>
              </div>
            </section>

            {/* Compatibility */}
            <section className="rounded-xl border border-outline-variant bg-surface p-5">
              <h2 className="text-sm font-bold text-on-surface">
                Device Compatibility
              </h2>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                Select the mobile models this product fits.
              </p>
              <div className="mt-4 grid max-h-64 gap-1.5 overflow-y-auto sm:grid-cols-2">
                {models.map((m) => (
                  <label
                    key={m.id}
                    className="flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 text-xs text-on-surface"
                  >
                    <input
                      type="checkbox"
                      checked={form.compatibleModelIds.includes(m.id)}
                      onChange={() => toggleModel(m.id)}
                      className="accent-primary"
                    />
                    {m.label}
                  </label>
                ))}
              </div>
            </section>
          </div>

          {/* Sidebar: visibility & flags */}
          <div className="flex flex-col gap-6">
            <section className="rounded-xl border border-outline-variant bg-surface p-5">
              <h2 className="text-sm font-bold text-on-surface">
                Visibility & Flags
              </h2>
              <div className="mt-4 flex flex-col gap-3 text-xs text-on-surface">
                {(
                  [
                    ["isActive", "Visible in store"],
                    ["isFeatured", "Featured on home"],
                    ["isBestSeller", "Bestseller badge"],
                    ["isNewArrival", "New arrival badge"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center justify-between gap-2">
                    {label}
                    <input
                      type="checkbox"
                      checked={form[key]}
                      onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                      className="h-4 w-8 accent-primary"
                    />
                  </label>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-outline-variant bg-surface p-5 text-xs text-on-surface-variant">
              <h2 className="text-sm font-bold text-on-surface">SKU / Barcode</h2>
              <p className="mt-2 leading-relaxed">
                The SKU <span className="font-mono text-on-surface">{form.sku}</span>{" "}
                doubles as the internal barcode reference. Use the product list
                export for label printing.
              </p>
            </section>
          </div>
        </div>
      </form>
    </AdminShell>
  );
}
