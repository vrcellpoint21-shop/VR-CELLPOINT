"use client";

import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Image as ImageIcon,
  IndianRupee,
  Package,
  Sparkles,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { extractModelFromProductName } from "@/features/catalog/services/catalog";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { AdminToast } from "../../../shared/components/ui/AdminToast";
import { MultiImagePickerField } from "../../../shared/components/media/MultiImagePickerField";
import {
  PreviewHighlight,
  ProductMobilePreview,
} from "./ProductMobilePreview";

interface CategoryOption {
  id: string;
  name: string;
  parentId?: string | null;
  isActive?: boolean;
}

interface BrandOption {
  id: string;
  name: string;
  isActive?: boolean;
}

const INPUT_CLS =
  "h-7 w-full rounded-md border border-slate-200 bg-white px-2 text-[12px] text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15";

const LABEL_CLS = "mb-0.5 block text-[11px] font-medium text-slate-600";

export function ProductEditView() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const router = useRouter();
  const previewRef = useRef<HTMLDivElement>(null);

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [brands, setBrands] = useState<BrandOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Basic Information
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [extractedModel, setExtractedModel] = useState("");
  const [modelManuallyEdited, setModelManuallyEdited] = useState(false);
  const [publishStatus, setPublishStatus] = useState<"PUBLISHED" | "DRAFT">(
    "PUBLISHED"
  );

  // Home Screen Placement Checkboxes
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isBestDealToday, setIsBestDealToday] = useState(false);
  const [isOfferOfTheDay, setIsOfferOfTheDay] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);

  // Product Media
  const [imageUrls, setImageUrls] = useState<string[]>([]);

  // Pricing & GST
  const [retailPrice, setRetailPrice] = useState("");
  const [wholesalePrice, setWholesalePrice] = useState("");
  const [mrp, setMrp] = useState("");
  const [taxRate, setTaxRate] = useState("");
  const [taxInclusive, setTaxInclusive] = useState(true);
  const [currentStock, setCurrentStock] = useState(0);
  const [lowStockThreshold, setLowStockThreshold] = useState(5);

  // Highlights & Preserved Specs
  const [highlights, setHighlights] = useState<PreviewHighlight[]>([]);
  const [newHighlightText, setNewHighlightText] = useState("");
  const [extraSpecs, setExtraSpecs] = useState<Record<string, unknown>>({});

  // Preview & Submission
  const [previewMode, setPreviewMode] = useState<"card" | "details">("details");
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch(`/api/admin/products/${id}`).then((r) => r.json()),
      fetch("/api/admin/categories").then((r) => r.json()),
      fetch("/api/admin/brands").then((r) => r.json()),
    ])
      .then(([productJson, catJson, brandJson]) => {
        if (cancelled) return;
        const p = productJson.product;
        if (!p) {
          setFeedback({ type: "err", text: "Product not found." });
          return;
        }

        const specObj =
          p.specifications &&
          typeof p.specifications === "object" &&
          !Array.isArray(p.specifications)
            ? (p.specifications as Record<string, unknown>)
            : {};

        setName(p.name ?? "");
        setCategoryId(p.categoryId ?? "");
        setBrandId(p.brandId ?? "");
        setPublishStatus(p.isActive === false ? "DRAFT" : "PUBLISHED");
        setIsNewArrival(Boolean(p.isNewArrival));
        setIsBestSeller(Boolean(p.isBestSeller));
        setIsFeatured(Boolean(p.isFeatured));
        setIsBestDealToday(
          specObj.isBestDealToday === true || specObj.isBestDealToday === "true"
        );
        setIsOfferOfTheDay(
          specObj.isOfferOfTheDay === true || specObj.isOfferOfTheDay === "true"
        );

        const existingModel =
          typeof specObj.compatibleModel === "string"
            ? specObj.compatibleModel
            : typeof specObj.model === "string"
              ? specObj.model
              : "";
        if (existingModel.trim()) {
          setExtractedModel(existingModel.trim());
          setModelManuallyEdited(true);
        }

        const inclusive = specObj.taxInclusive !== false;
        setTaxInclusive(inclusive);
        setTaxRate(
          p.taxRate !== undefined && p.taxRate !== null ? String(p.taxRate) : ""
        );

        const storedRetail = Number(p.retailPrice ?? 0);
        const storedWholesale = Number(p.wholesalePrice ?? 0);
        const gstNum = Number(p.taxRate ?? 0);
        if (!inclusive && gstNum > 0) {
          setRetailPrice(
            (
              typeof specObj.b2cBasePrice === "number"
                ? specObj.b2cBasePrice
                : storedRetail / (1 + gstNum / 100)
            ).toFixed(2)
          );
          setWholesalePrice(
            (
              typeof specObj.b2bBasePrice === "number"
                ? specObj.b2bBasePrice
                : storedWholesale / (1 + gstNum / 100)
            ).toFixed(2)
          );
        } else {
          setRetailPrice(String(storedRetail));
          setWholesalePrice(String(storedWholesale));
        }

        setMrp(p.mrp ? String(p.mrp) : "");
        setCurrentStock(Number(p.inventory?.quantity ?? 0));
        setLowStockThreshold(Number(p.inventory?.lowStockThreshold ?? 5));
        setImageUrls(
          Array.isArray(p.images)
            ? p.images.map((img: { url: string }) => img.url)
            : []
        );

        if (Array.isArray(specObj.highlights)) {
          setHighlights(
            specObj.highlights
              .filter(
                (h): h is { text: string; enabled?: boolean } =>
                  Boolean(h && typeof h === "object" && "text" in h)
              )
              .map((h, idx) => ({
                id: `hl-init-${idx}`,
                text: String(h.text),
                enabled: h.enabled !== false,
              }))
          );
        }

        setExtraSpecs(specObj);
        setCategories(
          (catJson.categories ?? []).filter(
            (c: CategoryOption) => c.isActive !== false
          )
        );
        setBrands(
          (brandJson.brands ?? []).filter((b: BrandOption) => b.isActive !== false)
        );
      })
      .catch(() => {
        if (!cancelled) {
          setFeedback({ type: "err", text: "Unable to load the product." });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (modelManuallyEdited) return;
    const brName = brands.find((b) => b.id === brandId)?.name;
    setExtractedModel(extractModelFromProductName(name, brName));
  }, [name, brandId, brands, modelManuallyEdited]);

  // Category hierarchy path & cascading levels
  const categoryHierarchy = useMemo(() => {
    const byId = new Map(categories.map((c) => [c.id, c]));
    const chain: string[] = [];
    let cursor = byId.get(categoryId);
    const seen = new Set<string>();
    while (cursor && !seen.has(cursor.id)) {
      seen.add(cursor.id);
      chain.unshift(cursor.id);
      cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
    }

    const pathLabel = chain
      .map((cid) => byId.get(cid)?.name)
      .filter(Boolean)
      .join(" → ");

    const levels: Array<{
      level: number;
      parentId: string | null;
      selectedId: string;
      options: CategoryOption[];
    }> = [];

    let parentCursor: string | null = null;
    let depth = 0;
    while (depth < 2) {
      const options = categories.filter((c) => (c.parentId ?? null) === parentCursor);
      if (options.length === 0) break;
      const sel = chain[depth] ?? "";
      levels.push({
        level: depth,
        parentId: parentCursor,
        selectedId: sel,
        options,
      });
      if (!sel) break;
      parentCursor = sel;
      depth += 1;
    }

    return { pathLabel, levels };
  }, [categories, categoryId]);

  const pricingSummary = useMemo(() => {
    const retailEntered = Math.max(0, Number(retailPrice) || 0);
    const wholesaleEntered = Math.max(0, Number(wholesalePrice) || 0);
    const gstPct =
      taxRate.trim() !== "" && Number.isFinite(Number(taxRate))
        ? Math.min(100, Math.max(0, Number(taxRate)))
        : 0;
    const mrpVal = mrp.trim() ? Number(mrp) : null;

    const b2cBaseExclGst = taxInclusive
      ? gstPct > 0
        ? retailEntered / (1 + gstPct / 100)
        : retailEntered
      : retailEntered;
    const b2cGstAmount = taxInclusive
      ? retailEntered - b2cBaseExclGst
      : b2cBaseExclGst * (gstPct / 100);
    const b2cFinal = taxInclusive ? retailEntered : b2cBaseExclGst + b2cGstAmount;

    const b2bBaseExclGst = taxInclusive
      ? gstPct > 0
        ? wholesaleEntered / (1 + gstPct / 100)
        : wholesaleEntered
      : wholesaleEntered;
    const b2bGstAmount = taxInclusive
      ? wholesaleEntered - b2bBaseExclGst
      : b2bBaseExclGst * (gstPct / 100);
    const b2bFinal = taxInclusive
      ? wholesaleEntered
      : b2bBaseExclGst + b2bGstAmount;

    const effectiveDiscountPct =
      mrpVal && mrpVal > b2cFinal && b2cFinal > 0
        ? Math.round(((mrpVal - b2cFinal) / mrpVal) * 100)
        : 0;

    return {
      b2cBaseExclGst,
      b2cGstAmount,
      b2bBaseExclGst,
      b2bGstAmount,
      gstPct,
      mrpVal,
      b2cFinal,
      b2bFinal,
      effectiveDiscountPct,
    };
  }, [retailPrice, wholesalePrice, taxRate, taxInclusive, mrp]);

  const addHighlight = () => {
    const text = newHighlightText.trim();
    if (!text) return;
    setHighlights((prev) => [
      ...prev,
      {
        id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
        enabled: true,
      },
    ]);
    setNewHighlightText("");
  };

  const moveHighlight = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= highlights.length) return;
    const next = [...highlights];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setHighlights(next);
  };

  const validateBeforeSave = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (!name.trim() || name.trim().length < 2) {
      errs.name = "Product name (at least 2 characters) is required.";
    }
    if (!categoryId) {
      errs.categoryId = "Select a product category.";
    }
    if (!brandId) {
      errs.brandId = "Select a spare part brand.";
    }
    if (
      taxRate.trim() === "" ||
      !Number.isFinite(Number(taxRate)) ||
      Number(taxRate) < 0 ||
      Number(taxRate) > 100
    ) {
      errs.taxRate = "Enter a valid GST percentage (0–100%).";
    }
    if (pricingSummary.b2cFinal <= 0) {
      errs.retailPrice = "B2C retail price must be greater than 0.";
    }
    if (pricingSummary.b2bFinal <= 0) {
      errs.wholesalePrice = "B2B wholesale price must be greater than 0.";
    }
    if (
      pricingSummary.b2bFinal > pricingSummary.b2cFinal &&
      pricingSummary.b2cFinal > 0
    ) {
      errs.wholesalePrice = "B2B price cannot exceed B2C selling price.";
    }
    if (
      pricingSummary.mrpVal !== null &&
      pricingSummary.mrpVal < pricingSummary.b2cFinal
    ) {
      errs.mrp = "MRP cannot be lower than B2C selling price.";
    }
    return errs;
  };

  const submitProduct = async (e?: FormEvent) => {
    e?.preventDefault();
    setFeedback(null);
    const errs = validateBeforeSave();
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setFeedback({ type: "err", text: Object.values(errs)[0] });
      return;
    }

    setSaving(true);
    try {
      const specsPayload: Record<string, unknown> = {
        ...extraSpecs,
        ...(extractedModel.trim()
          ? { compatibleModel: extractedModel.trim(), model: extractedModel.trim() }
          : {}),
        isBestDealToday,
        isOfferOfTheDay,
        taxInclusive,
        gstPercentage: pricingSummary.gstPct,
        b2cBasePrice: Number(pricingSummary.b2cBaseExclGst.toFixed(2)),
        b2cGstAmount: Number(pricingSummary.b2cGstAmount.toFixed(2)),
        b2bBasePrice: Number(pricingSummary.b2bBaseExclGst.toFixed(2)),
        b2bGstAmount: Number(pricingSummary.b2bGstAmount.toFixed(2)),
        highlights: highlights
          .filter((h) => h.text.trim())
          .map((h) => ({ text: h.text.trim(), enabled: h.enabled })),
      };

      const res = await fetch(`/api/admin/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          categoryId,
          brandId,
          retailPrice: Number(pricingSummary.b2cFinal.toFixed(2)),
          wholesalePrice: Number(pricingSummary.b2bFinal.toFixed(2)),
          mrp: pricingSummary.mrpVal,
          taxRate: Number(taxRate),
          isNewArrival,
          isBestSeller,
          isFeatured,
          isActive: publishStatus === "PUBLISHED",
          imageUrls,
          specifications: specsPayload,
        }),
      });

      const json = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json?.error ?? "Failed to update product.",
        });
        return;
      }

      setFeedback({ type: "ok", text: "Product updated. Redirecting..." });
      router.push(`/products/${id}`);
      router.refresh();
    } catch {
      setFeedback({ type: "err", text: "Network error updating product." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AdminShell>
        <p className="p-8 text-center text-sm text-slate-500">
          Loading product...
        </p>
      </AdminShell>
    );
  }

  const selectedBrandName = brands.find((b) => b.id === brandId)?.name ?? "";
  const stockStatusLabel =
    currentStock <= 0
      ? "Out of Stock"
      : currentStock <= lowStockThreshold
        ? "Low Stock"
        : "In Stock";

  return (
    <AdminShell>
      <form
        onSubmit={(e) => void submitProduct(e)}
        className="mx-auto flex max-w-[1380px] flex-col gap-3 pb-4"
      >
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Link href="/products" className="hover:text-primary">
                Products
              </Link>
              <span>/</span>
              <Link href={`/products/${id}`} className="hover:text-primary">
                {id}
              </Link>
              <span>/</span>
              <span className="font-medium text-slate-600">Edit</span>
            </div>
            <h1 className="text-[22px] font-bold leading-tight tracking-tight text-slate-900">
              Edit Product
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/products/${id}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Product</span>
            </Link>
          </div>
        </div>

        <AdminToast feedback={feedback} onDismiss={() => setFeedback(null)} />

        {/* Two-Column Workspace */}
        <div className="grid grid-cols-1 items-start gap-2.5 lg:grid-cols-[minmax(0,1fr)_225px]">
          <div className="flex min-w-0 flex-col gap-2.5">
            {/* Row 1: Basic Information */}
            <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-xs">
              <div className="flex items-center gap-1.5 border-b border-slate-100 pb-1.5">
                <Package className="h-3.5 w-3.5 text-blue-600" />
                <h2 className="text-[13px] font-semibold text-slate-900">
                  Basic Information
                </h2>
              </div>

              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="edit-product-name" className={LABEL_CLS}>
                    Product Name *
                  </label>
                  <input
                    id="edit-product-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setFieldErrors((p) => ({ ...p, name: "" }));
                    }}
                    placeholder="e.g. Samsung A34 5G OLED Display Combo"
                    className={`${INPUT_CLS} ${
                      fieldErrors.name ? "border-red-400" : ""
                    }`}
                  />
                  {fieldErrors.name ? (
                    <p className="mt-0.5 text-[11px] text-red-600">
                      {fieldErrors.name}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="edit-product-id"
                    className="mb-0.5 block text-[11px] font-medium text-slate-600"
                  >
                    Product ID (Locked)
                  </label>
                  <input
                    id="edit-product-id"
                    type="text"
                    value={id}
                    readOnly
                    className={`${INPUT_CLS} bg-slate-50 font-mono text-slate-500`}
                  />
                </div>

                <div>
                  <label htmlFor="edit-product-brand" className={LABEL_CLS}>
                    Spare Part Brand *
                  </label>
                  <select
                    id="edit-product-brand"
                    value={brandId}
                    onChange={(e) => setBrandId(e.target.value)}
                    className={INPUT_CLS}
                  >
                    <option value="">Select Brand</option>
                    {brands.map((br) => (
                      <option key={br.id} value={br.id}>
                        {br.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <div className="mb-0.5 flex items-center justify-between gap-2">
                    <label htmlFor="edit-product-category" className={LABEL_CLS}>
                      Category / Subcategory *
                    </label>
                    {categoryHierarchy.pathLabel ? (
                      <span className="text-[11px] font-medium text-blue-600">
                        {categoryHierarchy.pathLabel}
                      </span>
                    ) : null}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {categoryHierarchy.levels.map((lvl) => (
                      <select
                        key={`cat-lvl-${lvl.level}-${lvl.parentId ?? "root"}`}
                        id={lvl.level === 0 ? "edit-product-category" : undefined}
                        value={lvl.selectedId}
                        onChange={(e) => {
                          const resolvedId = e.target.value || lvl.parentId || "";
                          setCategoryId(resolvedId);
                        }}
                        className={INPUT_CLS}
                      >
                        <option value="">
                          {lvl.level === 0
                            ? "Select Main Category"
                            : "Subcategory (Optional)"}
                        </option>
                        {lvl.options.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    ))}
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLS}>
                    Mobile Model (Auto-extracted from Name)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={extractedModel}
                      onChange={(e) => {
                        setModelManuallyEdited(true);
                        setExtractedModel(e.target.value);
                      }}
                      placeholder="Auto-detected from product name"
                      className={INPUT_CLS}
                    />
                    {modelManuallyEdited ? (
                      <button
                        type="button"
                        onClick={() => {
                          setModelManuallyEdited(false);
                          const brName = brands.find((b) => b.id === brandId)?.name;
                          setExtractedModel(
                            extractModelFromProductName(name, brName)
                          );
                        }}
                        className="h-7 shrink-0 rounded-md border border-slate-200 px-2 text-[11px] font-medium text-blue-600 hover:bg-blue-50"
                      >
                        Auto
                      </button>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLS}>Publishing Status</label>
                  <select
                    value={publishStatus}
                    onChange={(e) =>
                      setPublishStatus(e.target.value as "PUBLISHED" | "DRAFT")
                    }
                    className={INPUT_CLS}
                  >
                    <option value="PUBLISHED">Published (Visible)</option>
                    <option value="DRAFT">Draft (Hidden)</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className={LABEL_CLS}>
                    Home Screen Placement (Select where this product appears)
                  </label>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {[
                      {
                        label: "New Arrivals",
                        checked: isNewArrival,
                        onChange: setIsNewArrival,
                      },
                      {
                        label: "Best Deals Today",
                        checked: isBestDealToday,
                        onChange: setIsBestDealToday,
                      },
                      {
                        label: "Offers of the Day",
                        checked: isOfferOfTheDay,
                        onChange: setIsOfferOfTheDay,
                      },
                      {
                        label: "Best Sellers",
                        checked: isBestSeller,
                        onChange: setIsBestSeller,
                      },
                      {
                        label: "Featured",
                        checked: isFeatured,
                        onChange: setIsFeatured,
                      },
                    ].map((opt) => (
                      <label
                        key={opt.label}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                          opt.checked
                            ? "border-blue-500 bg-blue-50 text-blue-700"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={opt.checked}
                          onChange={(e) => opt.onChange(e.target.checked)}
                          className="h-3.5 w-3.5 accent-blue-600"
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Row 2: Product Media */}
            <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                <div className="flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5 text-blue-600" />
                  <h2 className="text-[13px] font-semibold text-slate-900">
                    Product Media
                  </h2>
                </div>
                <span className="text-[11px] text-slate-500">
                  {imageUrls.length} / 8 uploaded
                </span>
              </div>
              <div className="mt-2.5">
                <MultiImagePickerField
                  compact
                  values={imageUrls}
                  onChange={setImageUrls}
                  searchQuery={name.trim() || id}
                  guideline="product"
                  maxKb={512}
                  onError={(msg) => setFeedback({ type: "err", text: msg })}
                />
              </div>
            </section>

            {/* Row 3: Price & Stock */}
            <section className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-1.5">
                  <IndianRupee className="h-3.5 w-3.5 text-primary" />
                  <h2 className="text-[14px] font-semibold text-slate-900">
                    Price &amp; Stock
                  </h2>
                </div>
                <span
                  className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                    stockStatusLabel === "Out of Stock"
                      ? "bg-red-50 text-red-700"
                      : stockStatusLabel === "Low Stock"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {stockStatusLabel} ({currentStock} units)
                </span>
              </div>

              {/* GST Mode & Percentage */}
              <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-700">
                      Price Mode:
                    </span>
                    <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => setTaxInclusive(true)}
                        className={`rounded px-2.5 py-1 text-[11px] font-semibold transition ${
                          taxInclusive
                            ? "bg-primary text-white"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Including GST
                      </button>
                      <button
                        type="button"
                        onClick={() => setTaxInclusive(false)}
                        className={`rounded px-2.5 py-1 text-[11px] font-semibold transition ${
                          !taxInclusive
                            ? "bg-primary text-white"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Without GST (Excl.)
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <label
                      htmlFor="edit-gst-rate"
                      className="text-[11px] font-semibold text-slate-700"
                    >
                      GST % *
                    </label>
                    <input
                      id="edit-gst-rate"
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={taxRate}
                      onChange={(e) => {
                        setTaxRate(e.target.value);
                        setFieldErrors((p) => ({ ...p, taxRate: "" }));
                      }}
                      placeholder="e.g. 18"
                      className={`h-7 w-20 rounded-md border bg-white px-2 text-[12px] font-semibold text-slate-900 outline-none focus:border-blue-500 ${
                        fieldErrors.taxRate ? "border-red-400" : "border-slate-200"
                      }`}
                    />
                    {["0", "5", "12", "18", "28"].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => {
                          setTaxRate(pct);
                          setFieldErrors((p) => ({ ...p, taxRate: "" }));
                        }}
                        className={`h-7 rounded-md border px-2 text-[11px] font-semibold transition ${
                          taxRate === pct
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
                {fieldErrors.taxRate ? (
                  <p className="mt-1 text-[11px] text-red-600">
                    {fieldErrors.taxRate}
                  </p>
                ) : null}
              </div>

              <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor="edit-retail-price" className={LABEL_CLS}>
                    B2C Price ({taxInclusive ? "Incl. GST" : "Without GST"}) (₹) *
                  </label>
                  <input
                    id="edit-retail-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={retailPrice}
                    onChange={(e) => setRetailPrice(e.target.value)}
                    placeholder="Enter B2C amount"
                    className={INPUT_CLS}
                  />
                  {fieldErrors.retailPrice ? (
                    <p className="mt-0.5 text-[11px] text-red-600">
                      {fieldErrors.retailPrice}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label htmlFor="edit-wholesale-price" className={LABEL_CLS}>
                    B2B Price ({taxInclusive ? "Incl. GST" : "Without GST"}) (₹) *
                  </label>
                  <input
                    id="edit-wholesale-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={wholesalePrice}
                    onChange={(e) => setWholesalePrice(e.target.value)}
                    placeholder="Enter B2B amount"
                    className={INPUT_CLS}
                  />
                  {fieldErrors.wholesalePrice ? (
                    <p className="mt-0.5 text-[11px] text-red-600">
                      {fieldErrors.wholesalePrice}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label htmlFor="edit-mrp-price" className={LABEL_CLS}>
                    MRP (₹)
                  </label>
                  <input
                    id="edit-mrp-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={mrp}
                    onChange={(e) => setMrp(e.target.value)}
                    placeholder="Enter MRP"
                    className={INPUT_CLS}
                  />
                  {fieldErrors.mrp ? (
                    <p className="mt-0.5 text-[11px] text-red-600">
                      {fieldErrors.mrp}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-col justify-end">
                  <Link
                    href="/inventory"
                    className="inline-flex h-7 items-center justify-center rounded-md border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-primary hover:bg-blue-50"
                  >
                    Adjust Stock in Inventory →
                  </Link>
                </div>
              </div>

              {(retailPrice.trim() || wholesalePrice.trim()) &&
              taxRate.trim() !== "" ? (
                <div className="mt-2.5 grid gap-2 rounded-lg border border-blue-100 bg-blue-50/50 px-3 py-2 text-[11px] sm:grid-cols-2">
                  <div>
                    <span className="font-semibold text-slate-700">
                      B2C Breakdown:{" "}
                    </span>
                    <span className="text-slate-600">
                      Base ₹{pricingSummary.b2cBaseExclGst.toFixed(2)} + GST (
                      {pricingSummary.gstPct}%) ₹
                      {pricingSummary.b2cGstAmount.toFixed(2)} ={" "}
                    </span>
                    <strong className="text-slate-900">
                      ₹{pricingSummary.b2cFinal.toFixed(2)}
                    </strong>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">
                      B2B Breakdown:{" "}
                    </span>
                    <span className="text-slate-600">
                      Base ₹{pricingSummary.b2bBaseExclGst.toFixed(2)} + GST (
                      {pricingSummary.gstPct}%) ₹
                      {pricingSummary.b2bGstAmount.toFixed(2)} ={" "}
                    </span>
                    <strong className="text-primary">
                      ₹{pricingSummary.b2bFinal.toFixed(2)}
                    </strong>
                  </div>
                </div>
              ) : null}
            </section>

            {/* Row 4: Product Highlights */}
            <section className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  <h2 className="text-[14px] font-semibold text-slate-900">
                    Product Highlights
                  </h2>
                </div>
                <span className="text-[11px] text-slate-500">
                  {highlights.filter((h) => h.enabled).length} active
                </span>
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newHighlightText}
                  onChange={(e) => setNewHighlightText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addHighlight();
                    }
                  }}
                  placeholder="Add highlight (e.g. Tested before dispatch)"
                  className={INPUT_CLS}
                />
                <button
                  type="button"
                  onClick={addHighlight}
                  className="h-7 shrink-0 rounded-md bg-blue-600 px-2.5 text-[11px] font-semibold text-white transition hover:bg-blue-700"
                >
                  + Add
                </button>
              </div>

              {highlights.length > 0 ? (
                <ul className="mt-2.5 space-y-1.5">
                  {highlights.map((hl, idx) => (
                    <li
                      key={hl.id}
                      className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-1.5"
                    >
                      <input
                        type="checkbox"
                        checked={hl.enabled}
                        onChange={(e) =>
                          setHighlights((prev) =>
                            prev.map((item) =>
                              item.id === hl.id
                                ? { ...item, enabled: e.target.checked }
                                : item
                            )
                          )
                        }
                        className="h-3.5 w-3.5 rounded accent-blue-600"
                      />
                      <input
                        type="text"
                        value={hl.text}
                        onChange={(e) =>
                          setHighlights((prev) =>
                            prev.map((item) =>
                              item.id === hl.id
                                ? { ...item, text: e.target.value }
                                : item
                            )
                          )
                        }
                        className={`flex-1 bg-transparent text-[13px] outline-none ${
                          hl.enabled
                            ? "text-slate-800"
                            : "text-slate-400 line-through"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => moveHighlight(idx, -1)}
                        disabled={idx === 0}
                        className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveHighlight(idx, 1)}
                        disabled={idx === highlights.length - 1}
                        className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setHighlights((prev) =>
                            prev.filter((item) => item.id !== hl.id)
                          )
                        }
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="Remove highlight"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          </div>

          {/* RIGHT: Sticky Mobile Preview */}
          <div ref={previewRef} className="lg:sticky lg:top-16">
            <ProductMobilePreview
              name={name}
              brandName={selectedBrandName}
              categoryPath={categoryHierarchy.pathLabel}
              imageUrls={imageUrls}
              mrp={pricingSummary.mrpVal}
              b2cFinalPrice={pricingSummary.b2cFinal}
              b2bFinalPrice={pricingSummary.b2bFinal}
              offerActive={false}
              offerTitle=""
              offerFinalPrice={pricingSummary.b2cFinal}
              stockEntered={true}
              stockQty={currentStock}
              lowStockThreshold={lowStockThreshold}
              allowBackorders={false}
              highlights={highlights}
              warrantyText=""
              deliveryText=""
              mode={previewMode}
              onModeChange={setPreviewMode}
            />
          </div>
        </div>

        {/* Bottom Save Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs">
          <p className="text-[12px] text-slate-500">
            Product ID:{" "}
            <span className="font-mono font-semibold text-slate-800">{id}</span>{" "}
            · B2C:{" "}
            <strong className="text-slate-800">
              ₹{pricingSummary.b2cFinal.toFixed(2)}
            </strong>{" "}
            · B2B:{" "}
            <strong className="text-primary">
              ₹{pricingSummary.b2bFinal.toFixed(2)}
            </strong>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/products/${id}`}
              className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
            >
              ← Back to Product
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="h-8 rounded-lg bg-primary px-4 text-[12px] font-semibold text-white shadow-xs transition hover:bg-secondary disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </form>
    </AdminShell>
  );
}
