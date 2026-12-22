"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ExternalLink, Pencil, X } from "lucide-react";
import { formatINR } from "@/features/catalog/services/pricing";
import {
  PreviewHighlight,
  ProductMobilePreview,
} from "./ProductMobilePreview";

interface ProductOfferSpec {
  enabled?: boolean;
  title?: string;
  type?: string;
  value?: number;
  startDate?: string | null;
  endDate?: string | null;
  minQty?: number;
  maxDiscount?: number | null;
  status?: string;
  finalOfferPrice?: number;
}

interface ProductSpecifications {
  productType?: string;
  warrantyText?: string;
  deliveryText?: string;
  purchaseCost?: number;
  taxInclusive?: boolean;
  retailDiscountPct?: number;
  wholesaleDiscountPct?: number;
  reorderLevel?: number;
  allowBackorders?: boolean;
  highlights?: Array<{ text?: string; enabled?: boolean }>;
  offer?: ProductOfferSpec;
}

interface ProductDetailPayload {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  specifications: ProductSpecifications | null;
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
    warehouseLocation?: string | null;
  } | null;
  images: Array<{
    id: string;
    url: string;
    altText: string | null;
    isPrimary: boolean;
    sortOrder: number;
  }>;
  stats: {
    unitsSold: number;
    revenue: number;
    wishlistCount: number;
  };
}

interface ProductQuickViewDrawerProps {
  productId: string | null;
  onClose: () => void;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 text-xs border-b border-slate-100 last:border-b-0">
      <span className="text-slate-500 shrink-0">{label}</span>
      <span className="font-medium text-slate-900 text-right break-words">
        {value}
      </span>
    </div>
  );
}

export function ProductQuickViewDrawer({
  productId,
  onClose,
}: ProductQuickViewDrawerProps) {
  if (!productId) return null;
  return (
    <ProductQuickViewDrawerInner
      key={productId}
      productId={productId}
      onClose={onClose}
    />
  );
}

function ProductQuickViewDrawerInner({
  productId,
  onClose,
}: {
  productId: string;
  onClose: () => void;
}) {
  const [product, setProduct] = useState<ProductDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<"card" | "details">("details");

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;

    fetch(`/api/admin/products/${encodeURIComponent(productId)}`)
      .then(async (res) => {
        const json = (await res.json()) as {
          product?: ProductDetailPayload;
          error?: string;
        };
        if (!res.ok || !json.product) {
          throw new Error(json.error ?? "Unable to load product details.");
        }
        if (!cancelled) {
          setProduct(json.product);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load product details."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [productId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const specs = product?.specifications ?? {};
  const highlights: PreviewHighlight[] = (specs.highlights ?? [])
    .filter((h) => h.text && h.text.trim())
    .map((h, idx) => ({
      id: `hl-${idx}`,
      text: h.text!.trim(),
      enabled: h.enabled !== false,
    }));

  const offer = specs.offer;
  const offerActive = Boolean(
    offer?.enabled && (offer.status ?? "ACTIVE") === "ACTIVE"
  );
  const imageUrls = product?.images.map((img) => img.url) ?? [];

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Product Quick View"
    >
      <aside
        className="animate-drawer-in flex h-full w-full max-w-[460px] flex-col border-l border-slate-200 bg-slate-50 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Drawer Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-slate-900">
              {product?.name ?? "Product Preview"}
            </h2>
            {product ? (
              <p className="truncate font-mono text-[11px] text-slate-500">
                {product.id}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {product ? (
              <>
                <Link
                  href={`/products/${product.id}/edit`}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-3 w-3" /> Edit
                </Link>
                <Link
                  href={`/products/${product.id}`}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50"
                  title="Open full product page"
                >
                  <ExternalLink className="h-3 w-3" /> Full
                </Link>
              </>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body: Mobile App Picture at Top + All Product Details Below */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
          {loading ? (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              Loading product preview & details...
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-700">
              {error}
            </div>
          ) : product ? (
            <>
              {/* TOP: Complete Mobile App Picture */}
              <section>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Mobile App Preview
                </p>
                <ProductMobilePreview
                  name={product.name}
                  brandName={product.brandName}
                  categoryPath={product.categoryName}
                  imageUrls={imageUrls}
                  mrp={product.mrp}
                  b2cFinalPrice={product.retailPrice}
                  b2bFinalPrice={product.wholesalePrice}
                  offerActive={offerActive}
                  offerTitle={offer?.title ?? ""}
                  offerFinalPrice={offer?.finalOfferPrice ?? product.retailPrice}
                  stockEntered={Boolean(product.inventory)}
                  stockQty={product.inventory?.quantity ?? 0}
                  lowStockThreshold={product.inventory?.lowStockThreshold ?? 5}
                  allowBackorders={Boolean(specs.allowBackorders)}
                  highlights={highlights}
                  warrantyText={specs.warrantyText ?? ""}
                  deliveryText={specs.deliveryText ?? ""}
                  mode={previewMode}
                  onModeChange={setPreviewMode}
                  containerClassName="flex flex-col rounded-lg border border-slate-200 bg-white p-2.5 shadow-xs"
                  frameClassName="mt-2 mx-auto flex h-[430px] w-full max-w-[260px] flex-col overflow-hidden rounded-[16px] border-2 border-slate-800 bg-slate-50 shadow-sm"
                />
              </section>

              {/* BOTTOM: All Added Product Details */}
              <section className="space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Added Product Details
                </p>

                {/* Basic Information */}
                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <h3 className="mb-1.5 text-xs font-semibold text-slate-900">
                    Basic Information
                  </h3>
                  <DetailRow label="Product Name" value={product.name} />
                  <DetailRow label="Product ID" value={product.id} />
                  <DetailRow label="Category" value={product.categoryName} />
                  <DetailRow label="Spare Part Brand" value={product.brandName} />
                  {specs.productType ? (
                    <DetailRow label="Product Type" value={specs.productType} />
                  ) : null}
                  <DetailRow
                    label="Status"
                    value={product.isActive ? "Published (Active)" : "Draft / Inactive"}
                  />
                  <DetailRow
                    label="Created"
                    value={new Date(product.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  />
                  {(product.isBestSeller || product.isNewArrival || product.isFeatured) ? (
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {product.isBestSeller ? (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                          Best Seller
                        </span>
                      ) : null}
                      {product.isNewArrival ? (
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                          New Arrival
                        </span>
                      ) : null}
                      {product.isFeatured ? (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Featured
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {/* Pricing & Tax */}
                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <h3 className="mb-1.5 text-xs font-semibold text-slate-900">
                    Pricing & Tax
                  </h3>
                  <DetailRow
                    label="B2C Retail Price"
                    value={formatINR(product.retailPrice)}
                  />
                  <DetailRow
                    label="B2B Wholesale Price"
                    value={formatINR(product.wholesalePrice)}
                  />
                  <DetailRow
                    label="MRP"
                    value={product.mrp ? formatINR(product.mrp) : "—"}
                  />
                  {typeof specs.purchaseCost === "number" ? (
                    <DetailRow
                      label="Purchase Cost"
                      value={formatINR(specs.purchaseCost)}
                    />
                  ) : null}
                  <DetailRow
                    label="Tax / GST"
                    value={`${product.taxRate}% (${
                      specs.taxInclusive ? "Tax Inclusive" : "Tax Exclusive"
                    })`}
                  />
                  {typeof specs.retailDiscountPct === "number" &&
                  specs.retailDiscountPct > 0 ? (
                    <DetailRow
                      label="Retail Discount"
                      value={`${specs.retailDiscountPct}%`}
                    />
                  ) : null}
                  {typeof specs.wholesaleDiscountPct === "number" &&
                  specs.wholesaleDiscountPct > 0 ? (
                    <DetailRow
                      label="Wholesale Discount"
                      value={`${specs.wholesaleDiscountPct}%`}
                    />
                  ) : null}
                  <DetailRow
                    label="Min B2B Order Qty"
                    value={`${product.minOrderQtyB2B} units`}
                  />
                </div>

                {/* Inventory & Warehouse */}
                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <h3 className="mb-1.5 text-xs font-semibold text-slate-900">
                    Inventory & Warehouse
                  </h3>
                  <DetailRow
                    label="Available Stock"
                    value={`${product.inventory?.quantity ?? 0} units`}
                  />
                  <DetailRow
                    label="Reserved Stock"
                    value={`${product.inventory?.reservedQty ?? 0} units`}
                  />
                  <DetailRow
                    label="Low Stock Alert"
                    value={`${product.inventory?.lowStockThreshold ?? 5} units`}
                  />
                  {typeof specs.reorderLevel === "number" ? (
                    <DetailRow
                      label="Reorder Level"
                      value={`${specs.reorderLevel} units`}
                    />
                  ) : null}
                  {product.inventory?.warehouseLocation ? (
                    <DetailRow
                      label="Warehouse"
                      value={product.inventory.warehouseLocation}
                    />
                  ) : null}
                  <DetailRow
                    label="Allow Backorders"
                    value={specs.allowBackorders ? "Yes" : "No"}
                  />
                </div>

                {/* Offer & Promotion */}
                {offer?.enabled ? (
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <h3 className="mb-1.5 text-xs font-semibold text-slate-900">
                      Offer & Promotion
                    </h3>
                    <DetailRow label="Offer Title" value={offer.title || "—"} />
                    <DetailRow label="Status" value={offer.status || "ACTIVE"} />
                    <DetailRow
                      label="Discount"
                      value={
                        offer.type === "PERCENTAGE"
                          ? `${offer.value ?? 0}%`
                          : formatINR(offer.value ?? 0)
                      }
                    />
                    {typeof offer.finalOfferPrice === "number" ? (
                      <DetailRow
                        label="Final Offer Price"
                        value={formatINR(offer.finalOfferPrice)}
                      />
                    ) : null}
                    {offer.startDate || offer.endDate ? (
                      <DetailRow
                        label="Validity"
                        value={`${offer.startDate ?? "Now"} → ${
                          offer.endDate ?? "No expiry"
                        }`}
                      />
                    ) : null}
                    {typeof offer.minQty === "number" && offer.minQty > 1 ? (
                      <DetailRow
                        label="Min Purchase Qty"
                        value={`${offer.minQty} units`}
                      />
                    ) : null}
                  </div>
                ) : null}

                {/* Highlights */}
                {highlights.length > 0 ? (
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <h3 className="mb-1.5 text-xs font-semibold text-slate-900">
                      Product Highlights ({highlights.length})
                    </h3>
                    <ul className="space-y-1">
                      {highlights.map((h) => (
                        <li
                          key={h.id}
                          className="flex items-center justify-between gap-2 text-xs text-slate-700"
                        >
                          <span>• {h.text}</span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                              h.enabled
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {h.enabled ? "Visible" : "Hidden"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {/* Delivery & Warranty */}
                {(specs.deliveryText || specs.warrantyText) ? (
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <h3 className="mb-1.5 text-xs font-semibold text-slate-900">
                      Delivery & Warranty
                    </h3>
                    {specs.deliveryText ? (
                      <DetailRow label="Delivery" value={specs.deliveryText} />
                    ) : null}
                    {specs.warrantyText ? (
                      <DetailRow label="Warranty" value={specs.warrantyText} />
                    ) : null}
                  </div>
                ) : null}

                {/* Media Gallery */}
                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <h3 className="mb-2 text-xs font-semibold text-slate-900">
                    Product Media ({product.images.length})
                  </h3>
                  {product.images.length === 0 ? (
                    <p className="text-xs text-slate-400">No images uploaded.</p>
                  ) : (
                    <div className="grid grid-cols-4 gap-2">
                      {product.images.map((img) => (
                        <div
                          key={img.id}
                          className="relative aspect-square overflow-hidden rounded-md border border-slate-200 bg-slate-50"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={img.url}
                            alt={img.altText || product.name}
                            className="h-full w-full object-contain"
                          />
                          {img.isPrimary ? (
                            <span className="absolute bottom-0.5 left-0.5 rounded bg-blue-600 px-1 py-0.5 text-[8px] font-semibold text-white">
                              Main
                            </span>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Performance Stats */}
                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <h3 className="mb-1.5 text-xs font-semibold text-slate-900">
                    Performance
                  </h3>
                  <DetailRow
                    label="Units Sold"
                    value={String(product.stats.unitsSold)}
                  />
                  <DetailRow
                    label="Revenue"
                    value={formatINR(product.stats.revenue)}
                  />
                  <DetailRow
                    label="Wishlist Saves"
                    value={String(product.stats.wishlistCount)}
                  />
                </div>
              </section>
            </>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
