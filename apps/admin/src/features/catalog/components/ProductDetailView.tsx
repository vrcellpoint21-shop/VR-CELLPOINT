"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { formatINR } from "@/features/catalog/services/pricing";

interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string | null;
  specifications: Record<string, string> | null;
  categoryId: string;
  categoryName: string;
  brandId: string;
  brandName: string;
  retailPrice: number;
  wholesalePrice: number;
  mrp: number | null;
  taxRate: number;
  minOrderQtyB2B: number;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  inventory: {
    quantity: number;
    reservedQty: number;
    lowStockThreshold: number;
  } | null;
  images: { id: string; url: string; altText: string | null; isPrimary: boolean }[];
  compatibility: { modelId: string; brand: string; model: string }[];
  customPrices: {
    id: string;
    customerName: string;
    customerEmail: string;
    price: number;
  }[];
  stats: { unitsSold: number; revenue: number; wishlistCount: number };
  movements: {
    id: string;
    type: string;
    quantityDelta: number;
    balanceAfter: number;
    notes: string | null;
    createdAt: string;
  }[];
}

const movementColor = (delta: number) =>
  delta >= 0
    ? "bg-success-container text-on-success-container"
    : "bg-error-container text-on-error-container";

export function ProductDetailView() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<
    "overview" | "images" | "specs" | "compatibility" | "stock" | "performance"
  >("overview");

  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);

  const load = async () => {
    if (!id) return;
    const res = await fetch(`/api/admin/products/${id}`);
    if (res.ok) {
      const json = (await res.json()) as { product: ProductDetail };
      setProduct(json.product);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!id) return;
    fetch(`/api/admin/products/${id}`)
      .then(async (res) => {
        if (!res.ok) return;
        const json = (await res.json()) as { product: ProductDetail };
        setProduct(json.product);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleArchive = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
      if (res.ok) {
        setShowArchiveConfirm(false);
        setLoading(true);
        await load();
      }
    } catch {
      // ignore network failure
    }
  };

  const handleVisibility = async () => {
    if (!product || !id) return;
    try {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !product.isActive }),
      });
      if (res.ok) {
        setLoading(true);
        await load();
      }
    } catch {
      // ignore network failure
    }
  };

  const exportCsv = () => {
    if (!product) return;
    const rows = [
      ["Field", "Value"],
      ["Name", product.name],
      ["SKU", product.sku],
      ["Category", product.categoryName],
      ["Brand", product.brandName],
      ["Retail Price", String(product.retailPrice)],
      ["Wholesale Price", String(product.wholesalePrice)],
      ["MRP", String(product.mrp ?? "")],
      ["Tax Rate %", String(product.taxRate)],
      ["MOQ (B2B)", String(product.minOrderQtyB2B)],
      ["Stock", String(product.inventory?.quantity ?? 0)],
      ["Units Sold", String(product.stats.unitsSold)],
      ["Revenue", String(product.stats.revenue)],
    ];
    const csv = rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `product-${product.sku}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <AdminShell>
        <p className="p-8 text-center text-sm text-on-surface-variant">Loading product...</p>
      </AdminShell>
    );
  }

  if (!product) {
    return (
      <AdminShell>
        <div className="p-8 text-center">
          <p className="text-sm font-semibold text-on-surface">Product not found</p>
          <Link href="/products" className="mt-2 inline-block text-xs font-semibold text-primary hover:underline">
            â† Back to Products
          </Link>
        </div>
      </AdminShell>
    );
  }

  const inStock = (product.inventory?.quantity ?? 0) > 0;

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-on-surface-variant">
              <Link href="/products" className="hover:text-primary">Products</Link>
              <span>/</span>
              <span className="text-on-surface">{product.sku}</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="font-display text-[26px] font-bold leading-tight text-on-surface">
                {product.name}
              </h1>
              {product.isBestSeller ? (
                <span className="rounded-full bg-warning-container px-2 py-0.5 text-[10px] font-bold text-on-warning-container">
                  BESTSELLER
                </span>
              ) : null}
              {product.isNewArrival ? (
                <span className="rounded-full bg-info-container px-2 py-0.5 text-[10px] font-bold text-on-info-container">
                  NEW
                </span>
              ) : null}
              {product.isFeatured ? (
                <span className="rounded-full bg-primary-container px-2 py-0.5 text-[10px] font-bold text-on-primary-container">
                  FEATURED
                </span>
              ) : null}
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  product.isActive
                    ? "bg-success-container text-on-success-container"
                    : "bg-error-container text-on-error-container"
                }`}
              >
                {product.isActive ? "VISIBLE" : "ARCHIVED"}
              </span>
            </div>
            <p className="text-sm text-on-surface-variant">
              {product.brandName} Â· {product.categoryName} Â· SKU{" "}
              <span className="font-mono">{product.sku}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={exportCsv}
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-xs font-semibold text-on-surface hover:border-primary"
            >
              Export CSV
            </button>
            <button
              onClick={() => void handleVisibility()}
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-xs font-semibold text-on-surface hover:border-primary"
            >
              {product.isActive ? "Hide from Store" : "Make Visible"}
            </button>
            <button
              onClick={() => {
                if (product.isActive) {
                  setShowArchiveConfirm((p) => !p);
                } else {
                  void handleVisibility();
                }
              }}
              className="rounded-lg border border-error px-3.5 py-2 text-xs font-semibold text-error hover:bg-error-container"
            >
              {product.isActive ? "Archive Product" : "Restore Product"}
            </button>
            <Link
              href={`/products/${id}/edit`}
              className="rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary hover:bg-secondary"
            >
              Edit Product
            </Link>
          </div>
        </div>

        {/* Archive confirm */}
        {showArchiveConfirm ? (
          <form
            onSubmit={handleArchive}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-error bg-error-container/40 p-4"
          >
            <p className="text-sm font-medium text-on-surface">
              {product.isActive
                ? "Archive this product? It will be hidden from the store but kept in history."
                : "This product is already archived. DELETE will keep it archived (soft)."}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowArchiveConfirm(false)}
                className="rounded-lg border border-outline-variant px-4 py-1.5 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-error px-4 py-1.5 text-xs font-semibold text-on-primary"
              >
                Confirm Archive
              </button>
            </div>
          </form>
        ) : null}

        {/* KPI strip */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {[
            { label: "Retail (B2C)", value: formatINR(product.retailPrice) },
            { label: "Wholesale (B2B)", value: formatINR(product.wholesalePrice) },
            {
              label: "In Stock",
              value: `${product.inventory?.quantity ?? 0}${product.inventory?.reservedQty ? ` (Â±${product.inventory.reservedQty} res.)` : ""}`,
              warn: !inStock,
            },
            { label: "Units Sold", value: String(product.stats.unitsSold) },
            { label: "Revenue", value: formatINR(product.stats.revenue) },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
                {kpi.label}
              </p>
              <p
                className={`mt-1 font-display text-xl font-bold tabular-nums ${
                  kpi.warn ? "text-error" : "text-on-surface"
                }`}
              >
                {kpi.value}
              </p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-outline-variant">
          {(
            [
              ["overview", "Overview"],
              ["images", `Images (${product.images.length})`],
              ["specs", "Specifications"],
              ["compatibility", `Compatibility (${product.compatibility.length})`],
              ["stock", "Stock & Movements"],
              ["performance", "Performance"],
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

        {/* Overview */}
        {tab === "overview" ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
              <h2 className="mb-3 font-display text-base font-bold text-on-surface">
                Product Information
              </h2>
              <dl className="divide-y divide-outline-variant text-sm">
                {[
                  ["Product ID", product.id],
                  ["Slug", product.slug],
                  ["Category", product.categoryName],
                  ["Brand", product.brandName],
                  ["MRP", product.mrp ? formatINR(product.mrp) : "â€”"],
                  ["GST Rate", `${product.taxRate}%`],
                  ["B2B Minimum Order Qty", String(product.minOrderQtyB2B)],
                  ["Created", new Date(product.createdAt).toLocaleDateString()],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2 py-2">
                    <dt className="text-xs text-on-surface-variant">{k}</dt>
                    <dd className="max-w-[60%] truncate font-semibold text-on-surface">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
              <h2 className="mb-3 font-display text-base font-bold text-on-surface">
                Description
              </h2>
              {product.description ? (
                <p className="whitespace-pre-line text-sm text-on-surface">
                  {product.description}
                </p>
              ) : (
                <p className="text-sm text-on-surface-variant">
                  No description â€” add one from the Edit Product screen.
                </p>
              )}
            </div>
          </div>
        ) : null}

        {/* Images */}
        {tab === "images" ? (
          <div className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
            {product.images.length === 0 ? (
              <p className="text-sm text-on-surface-variant">
                No images uploaded. Product image slots can be managed from the
                Edit Product screen (image URL registry).
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {product.images.map((img) => (
                  <figure
                    key={img.id}
                    className={`overflow-hidden rounded-xl border ${
                      img.isPrimary ? "border-primary" : "border-outline-variant"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.url}
                      alt={img.altText ?? product.name}
                      className="aspect-square w-full object-cover"
                    />
                    <figcaption className="truncate px-2 py-1.5 text-[11px] text-on-surface-variant">
                      {img.isPrimary ? "â˜… Primary" : img.altText ?? "Image"}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {/* Specs */}
        {tab === "specs" ? (
          <div className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
            {product.specifications &&
            Object.keys(product.specifications).length > 0 ? (
              <dl className="divide-y divide-outline-variant text-sm">
                {Object.entries(product.specifications).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2 py-2">
                    <dt className="text-xs font-semibold text-on-surface-variant">{k}</dt>
                    <dd className="max-w-[60%] font-medium text-on-surface">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-sm text-on-surface-variant">
                No specifications recorded â€” add them from the Edit Product screen.
              </p>
            )}
          </div>
        ) : null}

        {/* Compatibility */}
        {tab === "compatibility" ? (
          <div className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
            {product.compatibility.length === 0 ? (
              <p className="text-sm text-on-surface-variant">
                No device compatibility mapped. Assign models from the Edit
                Product screen.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {product.compatibility.map((c) => (
                  <span
                    key={c.modelId}
                    className="rounded-full border border-outline-variant bg-surface-container-low px-3 py-1 text-xs font-semibold text-on-surface"
                  >
                    {c.brand} {c.model}
                  </span>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {/* Stock & movements */}
        {tab === "stock" ? (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "On Hand", value: product.inventory?.quantity ?? 0 },
                { label: "Reserved", value: product.inventory?.reservedQty ?? 0 },
                {
                  label: "Low-Stock Threshold",
                  value: product.inventory?.lowStockThreshold ?? 0,
                },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
                    {s.label}
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-on-surface">
                    {s.value}
                  </p>
                </div>
              ))}
            </div>
            <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface shadow-sm">
              {product.movements.length === 0 ? (
                <p className="p-8 text-center text-sm text-on-surface-variant">
                  No stock movements recorded.
                </p>
              ) : (
                <table className="w-full border-collapse text-left">
                  <thead className="border-b border-outline-variant bg-surface-container-low">
                    <tr>
                      {["Date", "Type", "Change", "Balance", "Notes"].map((h) => (
                        <th key={h} className="px-4 py-3 text-xs font-semibold text-on-surface-variant">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {product.movements.map((m) => (
                      <tr key={m.id} className="hover:bg-surface-container-low">
                        <td className="px-4 py-3 text-xs text-on-surface-variant">
                          {new Date(m.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold text-on-surface">
                          {m.type.replaceAll("_", " ")}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${movementColor(m.quantityDelta)}`}>
                            {m.quantityDelta >= 0 ? "+" : ""}
                            {m.quantityDelta}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm tabular-nums">{m.balanceAfter}</td>
                        <td className="px-4 py-3 text-xs text-on-surface-variant">
                          {m.notes ?? "â€”"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        ) : null}

        {/* Performance */}
        {tab === "performance" ? (
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { label: "Units Sold (all time)", value: String(product.stats.unitsSold) },
              { label: "Revenue (all time)", value: formatINR(product.stats.revenue) },
              { label: "Wishlist Adds", value: String(product.stats.wishlistCount) },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
                  {kpi.label}
                </p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-on-surface">
                  {kpi.value}
                </p>
              </div>
            ))}
            {product.customPrices.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface shadow-sm md:col-span-3">
                <table className="w-full border-collapse text-left">
                  <thead className="border-b border-outline-variant bg-surface-container-low">
                    <tr>
                      {["Customer", "Email", "Special Price"].map((h) => (
                        <th key={h} className="px-4 py-3 text-xs font-semibold text-on-surface-variant">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {product.customPrices.map((cp) => (
                      <tr key={cp.id} className="hover:bg-surface-container-low">
                        <td className="px-4 py-3 text-sm text-on-surface">{cp.customerName}</td>
                        <td className="px-4 py-3 text-xs text-on-surface-variant">{cp.customerEmail}</td>
                        <td className="px-4 py-3 text-sm font-semibold tabular-nums">
                          {formatINR(cp.price)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </AdminShell>
  );
}
