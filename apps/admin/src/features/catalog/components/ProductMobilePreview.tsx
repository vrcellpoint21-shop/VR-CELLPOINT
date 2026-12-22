"use client";

import { useState } from "react";
import { ShieldCheck, ShoppingCart, Truck, Zap } from "lucide-react";

export interface PreviewHighlight {
  id: string;
  text: string;
  enabled: boolean;
}

export interface ProductMobilePreviewProps {
  name: string;
  brandName: string;
  categoryPath: string;
  imageUrls: string[];
  mrp: number | null;
  b2cFinalPrice: number;
  b2bFinalPrice: number;
  offerActive: boolean;
  offerTitle: string;
  offerFinalPrice: number;
  stockEntered: boolean;
  stockQty: number;
  lowStockThreshold: number;
  allowBackorders: boolean;
  highlights: PreviewHighlight[];
  warrantyText: string;
  deliveryText: string;
  mode: "card" | "details";
  onModeChange: (mode: "card" | "details") => void;
  containerClassName?: string;
  frameClassName?: string;
}

function formatINR(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "₹0";
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

export function ProductMobilePreview({
  name,
  brandName,
  categoryPath,
  imageUrls,
  mrp,
  b2cFinalPrice,
  b2bFinalPrice,
  offerActive,
  offerTitle,
  offerFinalPrice,
  stockEntered,
  stockQty,
  lowStockThreshold,
  allowBackorders,
  highlights,
  warrantyText,
  deliveryText,
  mode,
  onModeChange,
  containerClassName,
  frameClassName,
}: ProductMobilePreviewProps) {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [audience, setAudience] = useState<"B2C" | "B2B">("B2C");

  const displayPrice =
    audience === "B2B"
      ? b2bFinalPrice
      : offerActive && offerFinalPrice > 0
      ? offerFinalPrice
      : b2cFinalPrice;

  const effectiveMrp = mrp && mrp > displayPrice ? mrp : null;
  const discountPct =
    effectiveMrp && displayPrice > 0
      ? Math.round(((effectiveMrp - displayPrice) / effectiveMrp) * 100)
      : null;

  const heroImg = imageUrls[activeImageIdx] || imageUrls[0] || "";

  const stockBadge = !stockEntered
    ? { label: "Stock Not Set", cls: "bg-slate-100 text-slate-600" }
    : stockQty <= 0
    ? allowBackorders
      ? { label: "Backorder", cls: "bg-amber-50 text-amber-700" }
      : { label: "Out of Stock", cls: "bg-red-50 text-red-700" }
    : stockQty <= lowStockThreshold
    ? { label: `Low Stock (${stockQty})`, cls: "bg-amber-50 text-amber-700" }
    : { label: "In Stock", cls: "bg-emerald-50 text-emerald-700" };

  const enabledHighlights = highlights.filter((h) => h.enabled && h.text.trim());

  return (
    <div
      className={
        containerClassName ??
        "flex flex-col max-h-[calc(100vh-140px)] rounded-lg border border-slate-200 bg-white p-2 shadow-xs"
      }
    >
      <div className="flex shrink-0 items-center justify-between gap-1 border-b border-slate-100 pb-1.5">
        <span className="text-[11px] font-semibold text-slate-900">
          Preview
        </span>
        <div className="flex items-center gap-1">
          <div className="inline-flex rounded border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setAudience("B2C")}
              className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                audience === "B2C"
                  ? "bg-white text-blue-600 shadow-xs"
                  : "text-slate-600"
              }`}
            >
              B2C
            </button>
            <button
              type="button"
              onClick={() => setAudience("B2B")}
              className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                audience === "B2B"
                  ? "bg-white text-blue-600 shadow-xs"
                  : "text-slate-600"
              }`}
            >
              B2B
            </button>
          </div>
          <div className="inline-flex rounded border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => onModeChange("card")}
              className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                mode === "card"
                  ? "bg-white text-blue-600 shadow-xs"
                  : "text-slate-600"
              }`}
            >
              Card
            </button>
            <button
              type="button"
              onClick={() => onModeChange("details")}
              className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                mode === "details"
                  ? "bg-white text-blue-600 shadow-xs"
                  : "text-slate-600"
              }`}
            >
              Details
            </button>
          </div>
        </div>
      </div>

      {/* Smartphone Frame */}
      <div
        className={
          frameClassName ??
          "mt-1.5 mx-auto flex w-full max-w-[204px] flex-1 min-h-0 flex-col overflow-hidden rounded-[14px] border-2 border-slate-800 bg-slate-50 shadow-sm"
        }
      >
        {/* Status bar */}
        <div className="flex shrink-0 items-center justify-between bg-white px-2.5 py-1 text-[9px] font-semibold text-slate-700 border-b border-slate-100">
          <span>VR Mall</span>
          <span className="rounded-full bg-blue-50 px-1.5 py-0.5 text-[8px] text-blue-700">
            {audience}
          </span>
        </div>

        {mode === "card" ? (
          /* Product Card Preview */
          <div className="flex-1 min-h-0 overflow-y-auto p-2.5 bg-slate-50">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-2.5">
              <div className="relative flex h-36 items-center justify-center rounded-lg bg-white border border-slate-100">
                {heroImg ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={heroImg}
                    alt={name || "Product"}
                    className="h-32 w-full object-contain"
                  />
                ) : (
                  <span className="text-[11px] text-slate-400">No Image</span>
                )}
                {offerActive && offerTitle.trim() ? (
                  <span className="absolute left-1.5 top-1.5 rounded bg-blue-600 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                    {offerTitle}
                  </span>
                ) : null}
              </div>

              <div className="mt-2 space-y-1">
                <p className="text-[10px] font-medium text-slate-500">
                  {brandName || "Brand"} {categoryPath ? `· ${categoryPath.split(" → ").pop()}` : ""}
                </p>
                <p className="line-clamp-2 text-[12px] font-semibold text-slate-900 leading-snug">
                  {name.trim() || "Product Name Preview"}
                </p>

                <div className="flex items-baseline gap-1.5 pt-1">
                  <span className="text-[14px] font-bold text-slate-900">
                    {formatINR(displayPrice)}
                  </span>
                  {effectiveMrp ? (
                    <span className="text-[11px] text-slate-400 line-through">
                      {formatINR(effectiveMrp)}
                    </span>
                  ) : null}
                  {discountPct ? (
                    <span className="text-[10px] font-semibold text-emerald-600">
                      {discountPct}% off
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold ${stockBadge.cls}`}>
                    {stockBadge.label}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2 py-1 text-[10px] font-semibold text-white">
                    <ShoppingCart className="h-2.5 w-2.5" /> Add
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Product Details Preview */
          <div className="flex flex-1 min-h-0 flex-col bg-white">
            <div className="flex-1 min-h-0 overflow-y-auto">
              {/* Image Gallery */}
              <div className="relative flex h-28 items-center justify-center bg-white border-b border-slate-100 p-1.5">
                {heroImg ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={heroImg}
                    alt={name || "Product"}
                    className="h-24 w-full object-contain"
                  />
              ) : (
                <span className="text-[11px] text-slate-400">Upload product image</span>
              )}
              {offerActive && offerTitle.trim() ? (
                <span className="absolute left-2 top-2 rounded bg-blue-600 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                  {offerTitle}
                </span>
              ) : null}
            </div>

            {imageUrls.length > 1 ? (
              <div className="flex items-center justify-center gap-1.5 border-b border-slate-100 py-1.5 px-2">
                {imageUrls.slice(0, 5).map((url, idx) => (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`h-7 w-7 overflow-hidden rounded border ${
                      activeImageIdx === idx
                        ? "border-blue-600"
                        : "border-slate-200"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" className="h-full w-full object-contain" />
                  </button>
                ))}
              </div>
            ) : null}

            <div className="p-3 space-y-2.5">
              <div>
                <p className="text-[10px] font-medium text-blue-600">
                  {brandName || "Spare Part Brand"}
                </p>
                <h3 className="text-[13px] font-semibold text-slate-900 leading-snug">
                  {name.trim() || "Product Name Preview"}
                </h3>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold ${stockBadge.cls}`}>
                    {stockBadge.label}
                  </span>
                  <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-medium text-blue-700">
                    {audience} Price
                  </span>
                </div>
              </div>

              {/* Price & Offer */}
              <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[16px] font-bold text-slate-900">
                    {formatINR(displayPrice)}
                  </span>
                  {effectiveMrp ? (
                    <span className="text-[11px] text-slate-400 line-through">
                      {formatINR(effectiveMrp)}
                    </span>
                  ) : null}
                  {discountPct ? (
                    <span className="text-[11px] font-semibold text-emerald-600">
                      {discountPct}% off
                    </span>
                  ) : null}
                </div>
                {offerActive && offerTitle.trim() ? (
                  <p className="mt-0.5 text-[10px] font-medium text-blue-700">
                    Offer applied: {offerTitle}
                  </p>
                ) : null}
              </div>

              {/* Highlights */}
              {enabledHighlights.length > 0 ? (
                <div className="border-t border-slate-100 pt-2">
                  <p className="mb-1 text-[10px] font-semibold text-slate-600">
                    Highlights
                  </p>
                  <ul className="space-y-0.5">
                    {enabledHighlights.map((h) => (
                      <li key={h.id} className="text-[11px] text-slate-700">
                        • {h.text}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {/* Delivery & Warranty */}
              {(deliveryText || warrantyText) ? (
                <div className="flex flex-col gap-1 border-t border-slate-100 pt-2 text-[10px] text-slate-600">
                  {deliveryText ? (
                    <div className="flex items-center gap-1.5">
                      <Truck className="h-3 w-3 text-blue-600" />
                      <span>{deliveryText}</span>
                    </div>
                  ) : null}
                  {warrantyText ? (
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="h-3 w-3 text-emerald-600" />
                      <span>{warrantyText}</span>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Bottom Action Bar */}
            </div>
            <div className="shrink-0 grid grid-cols-2 gap-1.5 border-t border-slate-200 bg-white p-1.5">
              <div className="flex items-center justify-center gap-1 rounded-md border border-blue-600 py-1 text-[10px] font-semibold text-blue-600">
                <ShoppingCart className="h-3 w-3" /> Add to Cart
              </div>
              <div className="flex items-center justify-center gap-1 rounded-md bg-blue-600 py-1 text-[10px] font-semibold text-white">
                <Zap className="h-3 w-3" /> Buy Now
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
