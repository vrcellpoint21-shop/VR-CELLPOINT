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
  Wand2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  extractModelFromProductName,
} from "@/features/catalog/services/catalog";
import { formatProductId } from "@/shared/utils/product-id";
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

export function AddProductView() {
  const router = useRouter();
  const previewRef = useRef<HTMLDivElement>(null);

  // Catalog taxonomy options from DB
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [brands, setBrands] = useState<BrandOption[]>([]);
  const [warehouses, setWarehouses] = useState<string[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  // Section 1: Basic Information
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [extractedModel, setExtractedModel] = useState("");
  const [modelManuallyEdited, setModelManuallyEdited] = useState(false);
  const [publishStatus, setPublishStatus] = useState<"PUBLISHED" | "DRAFT">("PUBLISHED");

  // Home Screen Placement Checkboxes (New Arrivals checked by default)
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isBestDealToday, setIsBestDealToday] = useState(false);
  const [isOfferOfTheDay, setIsOfferOfTheDay] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);

  // Section 1B: Product Media
  const [imageUrls, setImageUrls] = useState<string[]>([]);

  // Section 2A: Pricing Configuration
  const [retailPrice, setRetailPrice] = useState("");
  const [wholesalePrice, setWholesalePrice] = useState("");
  const [mrp, setMrp] = useState("");
  const [purchaseCost, setPurchaseCost] = useState("");
  const [taxRate, setTaxRate] = useState("");
  const [taxInclusive, setTaxInclusive] = useState(true);
  const [retailDiscountPct, setRetailDiscountPct] = useState("");
  const [wholesaleDiscountPct, setWholesaleDiscountPct] = useState("");

  // Section 2B: Inventory Configuration
  const [initialStock, setInitialStock] = useState("");
  const [warehouse, setWarehouse] = useState("");
  const [lowStockAlert, setLowStockAlert] = useState("");
  const [reorderLevel, setReorderLevel] = useState("");
  const [warrantyText, setWarrantyText] = useState("");
  const [deliveryText, setDeliveryText] = useState("");
  const [allowBackorders, setAllowBackorders] = useState(false);

  // Section 3A: Product Highlights (Dynamic, zero hardcoded items)
  const [highlights, setHighlights] = useState<PreviewHighlight[]>([]);
  const [newHighlightText, setNewHighlightText] = useState("");

  // Section 3B: Offers & Promotions
  const [offerEnabled, setOfferEnabled] = useState(false);
  const [offerTitle, setOfferTitle] = useState("");
  const [offerType, setOfferType] = useState<"PERCENTAGE" | "FIXED">("PERCENTAGE");
  const [offerValue, setOfferValue] = useState("");
  const [offerStartDate, setOfferStartDate] = useState("");
  const [offerEndDate, setOfferEndDate] = useState("");
  const [offerMinQty, setOfferMinQty] = useState("");
  const [offerMaxDiscount, setOfferMaxDiscount] = useState("");
  const [offerStatus, setOfferStatus] = useState<
    "ACTIVE" | "SCHEDULED" | "DISABLED"
  >("ACTIVE");

  // Preview & Submission state
  const [previewMode, setPreviewMode] = useState<"card" | "details">("details");
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/categories"),
      fetch("/api/admin/brands"),
      fetch("/api/admin/settings"),
    ])
      .then(async ([cRes, bRes, sRes]) => {
        const cJson = (await cRes.json()) as { categories?: CategoryOption[] };
        const bJson = (await bRes.json()) as { brands?: BrandOption[] };
        const sJson = (await sRes.json().catch(() => ({}))) as {
          settings?: { warehouses?: string[] };
        };

        const cats = (cJson.categories ?? []).filter((c) => c.isActive !== false);
        const brs = (bJson.brands ?? []).filter((b) => b.isActive !== false);
        const whList = Array.isArray(sJson.settings?.warehouses)
          ? sJson.settings!.warehouses.filter((w) => typeof w === "string" && w.trim())
          : [];

        setCategories(cats);
        setBrands(brs);
        setWarehouses(whList);
      })
      .catch(() => {
        setFeedback({
          type: "err",
          text: "Unable to load categories or brands.",
        });
      })
      .finally(() => setLoadingOptions(false));
  }, []);

  const productIdPreview = useMemo(() => {
    const selectedCat = categories.find((c) => c.id === categoryId);
    const parentCat = selectedCat?.parentId
      ? categories.find((c) => c.id === selectedCat.parentId)
      : undefined;
    const brName = brands.find((b) => b.id === brandId)?.name;
    if (!brName && !selectedCat) return "Auto-assigned on save";
    return formatProductId({
      brandName: brName,
      categoryName: parentCat ? parentCat.name : selectedCat?.name,
      subcategoryName: parentCat ? selectedCat?.name : undefined,
      sequence: 1,
    }).replace(/-00001$/, "-XXXXX");
  }, [brandId, categoryId, categories, brands]);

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
      .map((id) => byId.get(id)?.name)
      .filter(Boolean)
      .join(" → ");

    const levels: Array<{
      level: number;
      parentId: string | null;
      selectedId: string;
      options: CategoryOption[];
    }> = [];

    levels.push({
      level: 0,
      parentId: null,
      selectedId: chain[0] ?? "",
      options: categories.filter((c) => !c.parentId),
    });

    let parentCursor = chain[0] ?? "";
    let depth = 1;
    while (parentCursor && depth < 10) {
      const children = categories.filter((c) => c.parentId === parentCursor);
      if (children.length === 0) break;
      const sel = chain[depth] ?? "";
      levels.push({
        level: depth,
        parentId: parentCursor,
        selectedId: sel,
        options: children,
      });
      parentCursor = sel;
      depth += 1;
    }

    return { pathLabel, levels };
  }, [categories, categoryId]);

  // Pricing calculations (B2C, B2B, and Offer kept strictly separate)
  const pricingSummary = useMemo(() => {
    const retailEntered = Math.max(0, Number(retailPrice) || 0);
    const wholesaleEntered = Math.max(0, Number(wholesalePrice) || 0);
    const gstPct =
      taxRate.trim() !== "" && Number.isFinite(Number(taxRate))
        ? Math.min(100, Math.max(0, Number(taxRate)))
        : 0;
    const mrpVal = mrp.trim() ? Number(mrp) : null;
    const costVal = Math.max(0, Number(purchaseCost) || 0);
    const rDisc = Math.min(90, Math.max(0, Number(retailDiscountPct) || 0));
    const wDisc = Math.min(90, Math.max(0, Number(wholesaleDiscountPct) || 0));

    const b2cAfterDisc = Math.max(0, retailEntered * (1 - rDisc / 100));
    const b2bAfterDisc = Math.max(0, wholesaleEntered * (1 - wDisc / 100));

    const b2cBaseExclGst = taxInclusive
      ? gstPct > 0
        ? b2cAfterDisc / (1 + gstPct / 100)
        : b2cAfterDisc
      : b2cAfterDisc;
    const b2cGstAmount = taxInclusive
      ? b2cAfterDisc - b2cBaseExclGst
      : b2cBaseExclGst * (gstPct / 100);
    const b2cFinal = taxInclusive ? b2cAfterDisc : b2cBaseExclGst + b2cGstAmount;

    const b2bBaseExclGst = taxInclusive
      ? gstPct > 0
        ? b2bAfterDisc / (1 + gstPct / 100)
        : b2bAfterDisc
      : b2bAfterDisc;
    const b2bGstAmount = taxInclusive
      ? b2bAfterDisc - b2bBaseExclGst
      : b2bBaseExclGst * (gstPct / 100);
    const b2bFinal = taxInclusive ? b2bAfterDisc : b2bBaseExclGst + b2bGstAmount;

    const effectiveDiscountPct =
      mrpVal && mrpVal > b2cFinal && b2cFinal > 0
        ? Math.round(((mrpVal - b2cFinal) / mrpVal) * 100)
        : rDisc > 0
        ? Math.round(rDisc)
        : 0;

    const estMarginPct =
      costVal > 0 && b2cFinal > 0
        ? Math.round(((b2cFinal - costVal) / b2cFinal) * 100)
        : null;

    let offerFinal = b2cFinal;
    const rawOfferVal = Math.max(0, Number(offerValue) || 0);
    const maxDiscCap = offerMaxDiscount.trim()
      ? Math.max(0, Number(offerMaxDiscount) || 0)
      : null;

    if (offerEnabled && offerStatus === "ACTIVE" && b2cFinal > 0 && rawOfferVal > 0) {
      let discountAmt =
        offerType === "PERCENTAGE"
          ? (b2cFinal * Math.min(100, rawOfferVal)) / 100
          : rawOfferVal;
      if (maxDiscCap !== null && maxDiscCap > 0) {
        discountAmt = Math.min(discountAmt, maxDiscCap);
      }
      offerFinal = Math.max(0, b2cFinal - discountAmt);
    }

    return {
      retailBase: b2cBaseExclGst,
      wholesaleBase: b2bBaseExclGst,
      b2cBaseExclGst,
      b2cGstAmount,
      b2bBaseExclGst,
      b2bGstAmount,
      gstPct,
      mrpVal,
      b2cFinal,
      b2bFinal,
      effectiveDiscountPct,
      estMarginPct,
      offerFinal,
    };
  }, [
    retailPrice,
    wholesalePrice,
    taxRate,
    taxInclusive,
    mrp,
    purchaseCost,
    retailDiscountPct,
    wholesaleDiscountPct,
    offerEnabled,
    offerStatus,
    offerType,
    offerValue,
    offerMaxDiscount,
  ]);

  const stockEntered = initialStock.trim() !== "";
  const stockNum = Math.max(0, Number(initialStock) || 0);
  const lowThresholdNum =
    lowStockAlert.trim() !== "" ? Math.max(0, Number(lowStockAlert) || 0) : 5;
  const stockStatusLabel = !stockEntered
    ? "Enter Stock"
    : stockNum <= 0
    ? "Out of Stock"
    : stockNum <= lowThresholdNum
    ? "Low Stock"
    : "In Stock";

  const addHighlight = () => {
    const text = newHighlightText.trim();
    if (!text) return;
    setHighlights((prev) => [
      ...prev,
      { id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text, enabled: true },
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

  const validateBeforeSave = (isDraft: boolean): Record<string, string> => {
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
    if (pricingSummary.b2bFinal > pricingSummary.b2cFinal && pricingSummary.b2cFinal > 0) {
      errs.wholesalePrice = "B2B price cannot exceed B2C selling price.";
    }
    if (
      pricingSummary.mrpVal !== null &&
      pricingSummary.mrpVal < pricingSummary.b2cFinal
    ) {
      errs.mrp = "MRP cannot be lower than B2C selling price.";
    }
    if (offerEnabled) {
      if (!offerTitle.trim()) {
        errs.offerTitle = "Offer title is required when offer is enabled.";
      }
      if (offerStartDate && offerEndDate && offerEndDate < offerStartDate) {
        errs.offerDates = "Offer end date must be after start date.";
      }
      if (pricingSummary.offerFinal < 0) {
        errs.offerValue = "Offer discount cannot make selling price negative.";
      }
    }
    if (!isDraft && imageUrls.length === 0) {
      errs.imageUrls = "Upload at least 1 product image before publishing (or Save as Draft).";
    }
    return errs;
  };

  const submitProduct = async (isDraft: boolean) => {
    setFeedback(null);
    const errs = validateBeforeSave(isDraft);
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setFeedback({
        type: "err",
        text: Object.values(errs)[0],
      });
      return;
    }

    setSaving(true);
    try {
      const specsPayload: Record<string, unknown> = {
        ...(extractedModel.trim()
          ? { compatibleModel: extractedModel.trim(), model: extractedModel.trim() }
          : {}),
        isBestDealToday,
        isOfferOfTheDay,
        ...(warrantyText.trim() ? { warrantyText: warrantyText.trim() } : {}),
        ...(deliveryText.trim() ? { deliveryText: deliveryText.trim() } : {}),
        ...(purchaseCost.trim() ? { purchaseCost: Number(purchaseCost) } : {}),
        taxInclusive,
        gstPercentage: pricingSummary.gstPct,
        b2cBasePrice: Number(pricingSummary.b2cBaseExclGst.toFixed(2)),
        b2cGstAmount: Number(pricingSummary.b2cGstAmount.toFixed(2)),
        b2bBasePrice: Number(pricingSummary.b2bBaseExclGst.toFixed(2)),
        b2bGstAmount: Number(pricingSummary.b2bGstAmount.toFixed(2)),
        retailDiscountPct: Number(retailDiscountPct) || 0,
        wholesaleDiscountPct: Number(wholesaleDiscountPct) || 0,
        reorderLevel: Number(reorderLevel) || 0,
        allowBackorders,
        highlights: highlights
          .filter((h) => h.text.trim())
          .map((h) => ({ text: h.text.trim(), enabled: h.enabled })),
        ...(offerEnabled
          ? {
              offer: {
                enabled: true,
                title: offerTitle.trim(),
                type: offerType,
                value: Number(offerValue) || 0,
                startDate: offerStartDate || null,
                endDate: offerEndDate || null,
                minQty: Number(offerMinQty) || 1,
                maxDiscount: offerMaxDiscount.trim() ? Number(offerMaxDiscount) : null,
                status: offerStatus,
                finalOfferPrice: pricingSummary.offerFinal,
              },
            }
          : {}),
      };

      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          categoryId,
          brandId,
          retailPrice: Number(pricingSummary.b2cFinal.toFixed(2)),
          wholesalePrice: Number(pricingSummary.b2bFinal.toFixed(2)),
          mrp: pricingSummary.mrpVal,
          taxRate: Number(taxRate),
          initialStock: stockNum,
          lowStockThreshold: lowThresholdNum,
          warehouseLocation: warehouse,
          isNewArrival,
          isBestSeller,
          isFeatured,
          isActive: !isDraft && publishStatus === "PUBLISHED",
          imageUrl: imageUrls[0] ?? null,
          imageUrls,
          specifications: specsPayload,
        }),
      });

      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error ?? "Failed to save product.",
        });
        return;
      }

      setFeedback({
        type: "ok",
        text: isDraft
          ? "Product saved as Draft. Redirecting..."
          : "Product published successfully. Redirecting...",
      });
      router.push("/products");
      router.refresh();
    } catch {
      setFeedback({ type: "err", text: "Network error saving product." });
    } finally {
      setSaving(false);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitProduct(false);
  };

  const selectedBrandName =
    brands.find((b) => b.id === brandId)?.name ?? "";

  return (
    <AdminShell>
      <form onSubmit={handleFormSubmit} className="flex flex-col gap-2.5 pb-4 max-w-full">
        {/* Top Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Link href="/products" className="hover:text-primary">
                Products
              </Link>
              <span>/</span>
              <span className="font-medium text-slate-600">Add Product</span>
            </div>
            <h1 className="text-[22px] font-bold leading-tight tracking-tight text-slate-900">
              Add New Product
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/products"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Products</span>
            </Link>
          </div>
        </div>

        <AdminToast feedback={feedback} onDismiss={() => setFeedback(null)} />

        {/* Main Two-Column Workspace: Left fluid form + Right 225px Sticky Preview */}
        <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-[minmax(0,1fr)_225px] items-start">
          {/* LEFT FORM */}
          <div className="flex flex-col gap-2.5 min-w-0">
            {/* Row 1: Basic Information (Full width of left panel for clean alignment) */}
            <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-xs">
              <div className="flex items-center gap-1.5 border-b border-slate-100 pb-1.5">
                <Package className="h-3.5 w-3.5 text-blue-600" />
                <h2 className="text-[13px] font-semibold text-slate-900">
                  Basic Information
                </h2>
              </div>

              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="product-name" className={LABEL_CLS}>
                    Product Name *
                  </label>
                  <input
                    id="product-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: "" }));
                    }}
                    placeholder="e.g. iPhone 15 Pro Max OLED Display"
                    className={`${INPUT_CLS} ${fieldErrors.name ? "border-red-400" : ""}`}
                  />
                  {fieldErrors.name ? (
                    <p className="mt-0.5 text-[11px] text-red-600">{fieldErrors.name}</p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="product-id-preview" className="mb-0.5 block text-[11px] font-medium text-slate-600">
                    Product ID (Auto-Generated)
                  </label>
                  <input
                    id="product-id-preview"
                    type="text"
                    value={productIdPreview}
                    readOnly
                    className={`${INPUT_CLS} bg-slate-50 font-mono text-slate-500`}
                  />
                </div>

                <div>
                  <label htmlFor="product-brand" className={LABEL_CLS}>
                    Spare Part Brand *
                  </label>
                  <select
                    id="product-brand"
                    value={brandId}
                    onChange={(e) => setBrandId(e.target.value)}
                    disabled={loadingOptions}
                    className={INPUT_CLS}
                  >
                    {brands.length === 0 ? (
                      <option value="">No brands</option>
                    ) : (
                      <>
                        <option value="">Select Brand</option>
                        {brands.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <div className="mb-0.5 flex items-center justify-between gap-2">
                    <label htmlFor="product-category" className="text-[11px] font-medium text-slate-600">
                      Category Hierarchy *
                    </label>
                    {categoryHierarchy.pathLabel ? (
                      <span className="truncate text-[11px] text-slate-500">
                        {categoryHierarchy.pathLabel}
                      </span>
                    ) : null}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {categoryHierarchy.levels.map((lvl) => (
                      <select
                        key={`cat-lvl-${lvl.level}-${lvl.parentId ?? "root"}`}
                        id={lvl.level === 0 ? "product-category" : undefined}
                        value={lvl.selectedId}
                        onChange={(e) => {
                          const resolvedId = e.target.value || lvl.parentId || "";
                          setCategoryId(resolvedId);
                        }}
                        disabled={loadingOptions}
                        className={INPUT_CLS}
                      >
                        {lvl.level === 0 ? (
                          lvl.options.length === 0 ? (
                            <option value="">No categories</option>
                          ) : (
                            <>
                              <option value="">Select Main Category</option>
                              {lvl.options.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                  {cat.name}
                                </option>
                              ))}
                            </>
                          )
                        ) : (
                          <>
                            <option value="">
                              {lvl.level === 1 ? "Subcategory (Optional)" : "Child Subcategory"}
                            </option>
                            {lvl.options.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.name}
                              </option>
                            ))}
                          </>
                        )}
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
                          setExtractedModel(extractModelFromProductName(name, brName));
                        }}
                        className="h-7 shrink-0 rounded-md border border-slate-200 px-2 text-[11px] font-medium text-blue-600 hover:bg-blue-50"
                      >
                        Auto
                      </button>
                    ) : null}
                  </div>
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

            {/* Row 2: Product Media (Full width of left panel so dropzone & thumbnails breathe) */}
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
                  onChange={(next) => {
                    setImageUrls(next);
                    setFieldErrors((prev) => ({ ...prev, imageUrls: "" }));
                  }}
                  searchQuery={name.trim() || "mobile spare part"}
                  guideline="product"
                  maxKb={512}
                  onError={(msg) => setFeedback({ type: "err", text: msg })}
                />
                {fieldErrors.imageUrls ? (
                  <p className="mt-1 text-[11px] text-red-600">{fieldErrors.imageUrls}</p>
                ) : null}
              </div>
            </section>

            {/* Row 2: Price & Stock */}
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
                  {stockStatusLabel}
                </span>
              </div>

              {/* GST Percentage & Inclusive/Exclusive Toggle */}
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
                      htmlFor="gst-rate"
                      className="text-[11px] font-semibold text-slate-700"
                    >
                      GST % *
                    </label>
                    <input
                      id="gst-rate"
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
                  <p className="mt-1 text-[11px] text-red-600">{fieldErrors.taxRate}</p>
                ) : null}
              </div>

              <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor="retail-price" className={LABEL_CLS}>
                    B2C Price ({taxInclusive ? "Incl. GST" : "Without GST"}) (₹) *
                  </label>
                  <input
                    id="retail-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={retailPrice}
                    onChange={(e) => setRetailPrice(e.target.value)}
                    placeholder="Enter B2C amount"
                    className={INPUT_CLS}
                  />
                  {fieldErrors.retailPrice ? (
                    <p className="mt-0.5 text-[11px] text-red-600">{fieldErrors.retailPrice}</p>
                  ) : null}
                </div>
                <div>
                  <label htmlFor="wholesale-price" className={LABEL_CLS}>
                    B2B Price ({taxInclusive ? "Incl. GST" : "Without GST"}) (₹) *
                  </label>
                  <input
                    id="wholesale-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={wholesalePrice}
                    onChange={(e) => setWholesalePrice(e.target.value)}
                    placeholder="Enter B2B amount"
                    className={INPUT_CLS}
                  />
                  {fieldErrors.wholesalePrice ? (
                    <p className="mt-0.5 text-[11px] text-red-600">{fieldErrors.wholesalePrice}</p>
                  ) : null}
                </div>
                <div>
                  <label htmlFor="mrp-price" className={LABEL_CLS}>
                    MRP (₹)
                  </label>
                  <input
                    id="mrp-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={mrp}
                    onChange={(e) => setMrp(e.target.value)}
                    placeholder="6999"
                    className={INPUT_CLS}
                  />
                  {fieldErrors.mrp ? (
                    <p className="mt-0.5 text-[11px] text-red-600">{fieldErrors.mrp}</p>
                  ) : null}
                </div>
                <div>
                  <label htmlFor="initial-stock" className={LABEL_CLS}>
                    Opening Stock Qty *
                  </label>
                  <input
                    id="initial-stock"
                    type="number"
                    min="0"
                    value={initialStock}
                    onChange={(e) => setInitialStock(e.target.value)}
                    placeholder="0"
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              {(retailPrice.trim() || wholesalePrice.trim()) && taxRate.trim() !== "" ? (
                <div className="mt-2.5 grid gap-2 rounded-lg border border-blue-100 bg-blue-50/50 px-3 py-2 text-[11px] sm:grid-cols-2">
                  <div>
                    <span className="font-semibold text-slate-700">B2C Breakdown: </span>
                    <span className="text-slate-600">
                      Base ₹{pricingSummary.b2cBaseExclGst.toFixed(2)} + GST ({pricingSummary.gstPct}%) ₹{pricingSummary.b2cGstAmount.toFixed(2)} ={" "}
                    </span>
                    <strong className="text-slate-900">
                      ₹{pricingSummary.b2cFinal.toFixed(2)}
                    </strong>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">B2B Breakdown: </span>
                    <span className="text-slate-600">
                      Base ₹{pricingSummary.b2bBaseExclGst.toFixed(2)} + GST ({pricingSummary.gstPct}%) ₹{pricingSummary.b2bGstAmount.toFixed(2)} ={" "}
                    </span>
                    <strong className="text-primary">
                      ₹{pricingSummary.b2bFinal.toFixed(2)}
                    </strong>
                  </div>
                </div>
              ) : null}
            </section>

            {/* Row 3: Product Highlights */}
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
                  className="h-7 shrink-0 rounded-md bg-primary px-3 text-[11px] font-semibold text-white hover:bg-secondary"
                >
                  Add
                </button>
              </div>

              {highlights.length === 0 ? (
                <p className="mt-2.5 text-[12px] text-slate-400">
                  No highlights added yet. Add bullet points for the mobile product page.
                </p>
              ) : (
                <ul className="mt-2.5 divide-y divide-slate-100">
                  {highlights.map((h, idx) => (
                    <li key={h.id} className="flex items-center gap-2 py-1.5">
                      <input
                        type="checkbox"
                        checked={h.enabled}
                        onChange={(e) =>
                          setHighlights((prev) =>
                            prev.map((item) =>
                              item.id === h.id
                                ? { ...item, enabled: e.target.checked }
                                : item
                            )
                          )
                        }
                        title="Enable/Disable highlight"
                      />
                      <input
                        type="text"
                        value={h.text}
                        onChange={(e) =>
                          setHighlights((prev) =>
                            prev.map((item) =>
                              item.id === h.id
                                ? { ...item, text: e.target.value }
                                : item
                            )
                          )
                        }
                        className="h-7 flex-1 rounded border border-transparent px-1.5 text-[12px] text-slate-800 hover:border-slate-200 focus:border-primary outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => moveHighlight(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveHighlight(idx, 1)}
                        disabled={idx === highlights.length - 1}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setHighlights((prev) =>
                            prev.filter((item) => item.id !== h.id)
                          )
                        }
                        className="p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* RIGHT 240px: Sticky Live Mobile App Preview */}
          <div ref={previewRef} className="lg:sticky lg:top-2 min-w-0">
            <ProductMobilePreview
              name={name}
              brandName={selectedBrandName}
              categoryPath={categoryHierarchy.pathLabel}
              imageUrls={imageUrls}
              mrp={pricingSummary.mrpVal}
              b2cFinalPrice={pricingSummary.b2cFinal}
              b2bFinalPrice={pricingSummary.b2bFinal}
              offerActive={offerEnabled && offerStatus === "ACTIVE"}
              offerTitle={offerTitle}
              offerFinalPrice={pricingSummary.offerFinal}
              stockEntered={stockEntered}
              stockQty={stockNum}
              lowStockThreshold={lowThresholdNum}
              allowBackorders={allowBackorders}
              highlights={highlights}
              warrantyText={warrantyText}
              deliveryText={deliveryText}
              mode={previewMode}
              onModeChange={setPreviewMode}
            />
          </div>
        </div>

        {/* Bottom Save & Publish Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs">
          <p className="text-[12px] text-slate-500">
            Product ID: <span className="font-mono font-semibold text-slate-800">{productIdPreview}</span> ·
            B2C: <strong className="text-slate-800">₹{pricingSummary.b2cFinal.toFixed(0)}</strong> ·
            B2B: <strong className="text-primary">₹{pricingSummary.b2bFinal.toFixed(0)}</strong>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPreviewMode("details");
                previewRef.current?.scrollIntoView({ behavior: "smooth" });
              }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-[12px] font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Preview
            </button>
            <button
              type="button"
              disabled={saving || loadingOptions}
              onClick={() => void submitProduct(true)}
              className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-[12px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Save Draft
            </button>
            <button
              type="submit"
              disabled={saving || loadingOptions}
              className="h-8 rounded-lg bg-primary px-4 text-[12px] font-semibold text-white shadow-xs transition hover:bg-secondary active:scale-[0.98] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Publish Product"}
            </button>
          </div>
        </div>
      </form>
    </AdminShell>
  );
}
