"use client";

import Link from "next/link";
import { ChangeEvent, useEffect, useMemo, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";

interface SelectOption {
  id: string;
  name: string;
}

interface AnalyzedRow {
  rowNumber: number;
  name: string;
  sku: string;
  skuAuto: boolean;
  categoryName: string;
  categoryId: string;
  categoryStatus: "existing" | "new" | "missing";
  brandName: string;
  brandId: string;
  brandStatus: "existing" | "new" | "missing";
  retailPrice: number;
  wholesalePrice: number;
  mrp: number | null;
  taxRate: number;
  minOrderQtyB2B: number;
  initialStock: number;
  lowStockThreshold: number;
  description: string;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
  error: string | null;
}

const TEMPLATE_HEADERS = [
  "name",
  "sku",
  "category",
  "brand",
  "retailPrice",
  "wholesalePrice",
  "mrp",
  "taxRate",
  "minOrderQtyB2B",
  "initialStock",
  "lowStockThreshold",
  "description",
  "isNewArrival",
  "isBestSeller",
  "isFeatured",
];

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseBoolCell(raw: string | undefined, fallback: boolean): boolean {
  if (!raw) return fallback;
  const v = raw.trim().toLowerCase();
  if (["true", "yes", "1", "y"].includes(v)) return true;
  if (["false", "no", "0", "n"].includes(v)) return false;
  return fallback;
}

export function BulkImportView() {
  const [categories, setCategories] = useState<SelectOption[]>([]);
  const [brands, setBrands] = useState<SelectOption[]>([]);
  const [fallbackCategoryId, setFallbackCategoryId] = useState("");
  const [fallbackBrandId, setFallbackBrandId] = useState("");
  const [csvText, setCsvText] = useState(
    `${TEMPLATE_HEADERS.join(",")}\n`
  );
  const [submitting, setSubmitting] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadTaxonomies = async () => {
    try {
      const [cRes, bRes] = await Promise.all([
        fetch("/api/admin/categories"),
        fetch("/api/admin/brands"),
      ]);
      const cJson = (await cRes.json()) as { categories?: SelectOption[] };
      const bJson = (await bRes.json()) as { brands?: SelectOption[] };
      const cats = cJson.categories ?? [];
      const brs = bJson.brands ?? [];
      setCategories(cats);
      setBrands(brs);
      if (cats[0]) setFallbackCategoryId((prev) => prev || cats[0].id);
      if (brs[0]) setFallbackBrandId((prev) => prev || brs[0].id);
    } catch {
      setErrorMsg("Unable to load categories and brands.");
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetch("/api/admin/categories"), fetch("/api/admin/brands")])
      .then(async ([cRes, bRes]) => {
        if (cancelled) return;
        const cJson = (await cRes.json()) as { categories?: SelectOption[] };
        const bJson = (await bRes.json()) as { brands?: SelectOption[] };
        const cats = cJson.categories ?? [];
        const brs = bJson.brands ?? [];
        setCategories(cats);
        setBrands(brs);
        if (cats[0]) setFallbackCategoryId((prev) => prev || cats[0].id);
        if (brs[0]) setFallbackBrandId((prev) => prev || brs[0].id);
      })
      .catch(() => {
        if (!cancelled) setErrorMsg("Unable to load categories and brands.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleDownloadTemplate = () => {
    const sampleCat = categories[0]?.name ?? "OLED Displays";
    const sampleBrand = brands[0]?.name ?? "Apple";
    const sampleRow1 = [
      '"iPhone 15 Pro Max OLED Display Assembly"',
      "",
      `"${sampleCat}"`,
      `"${sampleBrand}"`,
      "12500",
      "9800",
      "14999",
      "18",
      "2",
      "15",
      "5",
      '"Original quality OLED display with True Tone support"',
      "true",
      "true",
      "false",
    ].join(",");
    const sampleRow2 = [
      '"Samsung S24 Ultra Original Battery 5000mAh"',
      "VR-SAM-BAT-S24U",
      '"Batteries"',
      '"Samsung"',
      "2850",
      "2150",
      "3499",
      "18",
      "5",
      "30",
      "10",
      '"Zero-cycle OEM battery pack"',
      "true",
      "false",
      "false",
    ].join(",");

    const content = `\uFEFF${TEMPLATE_HEADERS.join(",")}\n${sampleRow1}\n${sampleRow2}\n`;
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "vrshop1-bulk-products-template.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text.replace(/^\uFEFF/, ""));
    setResultMsg(null);
    setErrorMsg(null);
  };

  const analyzed = useMemo(() => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return [] as AnalyzedRow[];

    const firstCells = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const hasHeader =
      firstCells.includes("name") ||
      firstCells.includes("sku") ||
      firstCells.includes("retailprice");

    const headerMap = new Map<string, number>();
    if (hasHeader) {
      firstCells.forEach((h, idx) => headerMap.set(h, idx));
    }
    const dataLines = hasHeader ? lines.slice(1) : lines;

    const catMap = new Map(
      categories.map((c) => [c.name.trim().toLowerCase(), c])
    );
    const brandMap = new Map(
      brands.map((b) => [b.name.trim().toLowerCase(), b])
    );
    const fallbackCat = categories.find((c) => c.id === fallbackCategoryId);
    const fallbackBr = brands.find((b) => b.id === fallbackBrandId);

    return dataLines.map((line, idx): AnalyzedRow => {
      const cells = parseCsvLine(line);
      const getCol = (names: string[], legacyIdx?: number) => {
        if (hasHeader) {
          for (const n of names) {
            const pos = headerMap.get(n.toLowerCase());
            if (pos !== undefined) return cells[pos] ?? "";
          }
          return "";
        }
        return legacyIdx !== undefined ? cells[legacyIdx] ?? "" : "";
      };

      const name = getCol(["name", "productname", "product"], 1);
      const rawSku = getCol(["sku"], 0);
      const skuAuto = !rawSku.trim();
      const rawCategory = getCol(["category", "categoryname"], undefined);
      const rawBrand = getCol(["brand", "brandname"], undefined);

      const retailPrice = Number(getCol(["retailprice", "retail"], 2));
      const wholesalePrice = Number(getCol(["wholesaleprice", "wholesale"], 3));
      const mrpRaw = getCol(["mrp"], undefined);
      const mrp = mrpRaw && Number(mrpRaw) > 0 ? Number(mrpRaw) : null;
      const taxRaw = getCol(["taxrate", "gst", "tax"], undefined);
      const taxRate = taxRaw !== "" && !Number.isNaN(Number(taxRaw)) ? Number(taxRaw) : 18;
      const moqRaw = getCol(["minorderqtyb2b", "moq", "b2bmoq"], undefined);
      const minOrderQtyB2B = moqRaw && Number(moqRaw) >= 1 ? Math.floor(Number(moqRaw)) : 1;
      const stockRaw = getCol(["initialstock", "stock", "qty"], 4);
      const initialStock = stockRaw !== "" && !Number.isNaN(Number(stockRaw)) ? Math.floor(Number(stockRaw)) : 0;
      const lowRaw = getCol(["lowstockthreshold", "lowstock"], undefined);
      const lowStockThreshold = lowRaw !== "" && !Number.isNaN(Number(lowRaw)) ? Math.floor(Number(lowRaw)) : 5;
      const description = getCol(["description", "desc"], undefined);
      const isNewArrival = parseBoolCell(getCol(["isnewarrival", "newarrival"], undefined), true);
      const isBestSeller = parseBoolCell(getCol(["isbestseller", "bestseller"], undefined), false);
      const isFeatured = parseBoolCell(getCol(["isfeatured", "featured"], undefined), false);

      let categoryName = rawCategory.trim();
      let categoryId = "";
      let categoryStatus: AnalyzedRow["categoryStatus"] = "missing";
      if (categoryName) {
        const matched = catMap.get(categoryName.toLowerCase());
        if (matched) {
          categoryId = matched.id;
          categoryName = matched.name;
          categoryStatus = "existing";
        } else {
          categoryStatus = "new";
        }
      } else if (fallbackCat) {
        categoryId = fallbackCat.id;
        categoryName = fallbackCat.name;
        categoryStatus = "existing";
      }

      let brandName = rawBrand.trim();
      let brandId = "";
      let brandStatus: AnalyzedRow["brandStatus"] = "missing";
      if (brandName) {
        const matched = brandMap.get(brandName.toLowerCase());
        if (matched) {
          brandId = matched.id;
          brandName = matched.name;
          brandStatus = "existing";
        } else {
          brandStatus = "new";
        }
      } else if (fallbackBr) {
        brandId = fallbackBr.id;
        brandName = fallbackBr.name;
        brandStatus = "existing";
      }

      let error: string | null = null;
      if (!name || name.trim().length < 2) error = "Product name missing";
      else if (categoryStatus === "missing") error = "Category missing";
      else if (brandStatus === "missing") error = "Brand missing";
      else if (!Number.isFinite(retailPrice) || retailPrice <= 0) error = "Invalid retailPrice";
      else if (!Number.isFinite(wholesalePrice) || wholesalePrice <= 0) error = "Invalid wholesalePrice";
      else if (wholesalePrice > retailPrice) error = "Wholesale > Retail price";
      else if (initialStock < 0) error = "Negative stock";

      return {
        rowNumber: idx + 1,
        name: name.trim(),
        sku: rawSku.trim().toUpperCase(),
        skuAuto,
        categoryName,
        categoryId,
        categoryStatus,
        brandName,
        brandId,
        brandStatus,
        retailPrice,
        wholesalePrice,
        mrp,
        taxRate,
        minOrderQtyB2B,
        initialStock,
        lowStockThreshold,
        description,
        isNewArrival,
        isBestSeller,
        isFeatured,
        error,
      };
    });
  }, [csvText, categories, brands, fallbackCategoryId, fallbackBrandId]);

  const analysisStats = useMemo(() => {
    const validRows = analyzed.filter((r) => !r.error);
    const errorRows = analyzed.filter((r) => r.error);
    const newCategories = new Set(
      analyzed.filter((r) => r.categoryStatus === "new").map((r) => r.categoryName.toLowerCase())
    );
    const newBrands = new Set(
      analyzed.filter((r) => r.brandStatus === "new").map((r) => r.brandName.toLowerCase())
    );
    const autoSkuCount = analyzed.filter((r) => r.skuAuto && !r.error).length;
    return {
      total: analyzed.length,
      valid: validRows.length,
      errors: errorRows.length,
      newCategories: newCategories.size,
      newBrands: newBrands.size,
      autoSkuCount,
    };
  }, [analyzed]);

  const handleImport = async () => {
    setErrorMsg(null);
    setResultMsg(null);

    const validRows = analyzed.filter((r) => !r.error);
    if (validRows.length === 0) {
      setErrorMsg("No valid product rows found. Download the template or check row errors below.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/products/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rows: validRows.map((r) => ({
            name: r.name,
            sku: r.sku || undefined,
            categoryId: r.categoryId || undefined,
            categoryName: r.categoryName || undefined,
            brandId: r.brandId || undefined,
            brandName: r.brandName || undefined,
            retailPrice: r.retailPrice,
            wholesalePrice: r.wholesalePrice,
            mrp: r.mrp,
            taxRate: r.taxRate,
            minOrderQtyB2B: r.minOrderQtyB2B,
            initialStock: r.initialStock,
            lowStockThreshold: r.lowStockThreshold,
            description: r.description || null,
            isNewArrival: r.isNewArrival,
            isBestSeller: r.isBestSeller,
            isFeatured: r.isFeatured,
          })),
        }),
      });
      const json = (await res.json()) as {
        createdCount?: number;
        autoCreatedCategories?: number;
        autoCreatedBrands?: number;
        errors?: string[];
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(json.error ?? "Import failed.");
        return;
      }
      await loadTaxonomies();
      setResultMsg(
        `Imported ${json.createdCount ?? 0} product(s). Auto-created ${json.autoCreatedCategories ?? 0} category(ies) & ${json.autoCreatedBrands ?? 0} brand(s).${
          json.errors && json.errors.length > 0
            ? ` Skipped: ${json.errors.join(" | ")}`
            : ""
        }`
      );
    } catch {
      setErrorMsg("Network error during bulk import.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Bulk Excel / CSV Product Import
            </h1>
            <p className="text-sm text-on-surface-variant">
              Download the Excel-ready CSV template, upload or paste rows, and preview brand, category &amp; auto-SKU analysis before importing.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary"
            >
              Download Excel / CSV Template
            </button>
            <Link
              href="/products"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-xs font-semibold text-on-surface hover:border-primary"
            >
              â† Back to Products
            </Link>
          </div>
        </div>

        {errorMsg ? (
          <div className="rounded-lg bg-error-container px-4 py-3 text-sm font-medium text-on-error-container">
            {errorMsg}
          </div>
        ) : null}
        {resultMsg ? (
          <div className="rounded-lg bg-success-container px-4 py-3 text-sm font-medium text-on-success-container">
            {resultMsg}
          </div>
        ) : null}

        <div className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
              Upload Excel CSV File (.csv)
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => void handleFileUpload(e)}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 text-xs text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
              Default Category (if cell blank)
              <select
                value={fallbackCategoryId}
                onChange={(e) => setFallbackCategoryId(e.target.value)}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
              Default Brand (if cell blank)
              <select
                value={fallbackBrandId}
                onChange={(e) => setFallbackBrandId(e.target.value)}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
              >
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="rounded-lg bg-surface-container-low px-3.5 py-2.5 text-xs text-on-surface-variant">
            <span className="font-semibold text-on-surface">Template Columns:</span>{" "}
            <span className="font-mono">{TEMPLATE_HEADERS.join(", ")}</span>. Leave{" "}
            <span className="font-mono">sku</span> blank to auto-generate it, and any new{" "}
            <span className="font-mono">category</span> or <span className="font-mono">brand</span> names are automatically created.
          </div>

          <textarea
            rows={7}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low p-3 font-mono text-xs text-on-surface"
          />

          {analyzed.length > 0 ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-surface-container-low px-3 py-1 font-semibold text-on-surface">
                  Total: {analysisStats.total}
                </span>
                <span className="rounded-full bg-emerald-100 px-3 py-1 font-semibold text-emerald-800">
                  Ready: {analysisStats.valid}
                </span>
                <span className="rounded-full bg-blue-100 px-3 py-1 font-semibold text-blue-800">
                  Auto-SKU: {analysisStats.autoSkuCount}
                </span>
                <span className="rounded-full bg-amber-100 px-3 py-1 font-semibold text-amber-800">
                  New Categories: {analysisStats.newCategories}
                </span>
                <span className="rounded-full bg-amber-100 px-3 py-1 font-semibold text-amber-800">
                  New Brands: {analysisStats.newBrands}
                </span>
                {analysisStats.errors > 0 ? (
                  <span className="rounded-full bg-rose-100 px-3 py-1 font-semibold text-rose-800">
                    Errors: {analysisStats.errors}
                  </span>
                ) : null}
              </div>

              <div className="overflow-x-auto rounded-lg border border-outline-variant">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="border-b border-outline-variant bg-surface-container-low text-on-surface-variant">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Product Name</th>
                      <th className="px-3 py-2">SKU</th>
                      <th className="px-3 py-2">Category</th>
                      <th className="px-3 py-2">Brand</th>
                      <th className="px-3 py-2">Retail / Wholesale</th>
                      <th className="px-3 py-2">Stock</th>
                      <th className="px-3 py-2">Analysis</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {analyzed.map((r) => (
                      <tr key={r.rowNumber} className="hover:bg-surface-container-low">
                        <td className="px-3 py-2 text-on-surface-variant">{r.rowNumber}</td>
                        <td className="px-3 py-2 font-semibold text-on-surface">{r.name || "â€”"}</td>
                        <td className="px-3 py-2 font-mono">
                          {r.skuAuto ? (
                            <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800">
                              AUTO
                            </span>
                          ) : (
                            r.sku
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {r.categoryName || "â€”"}{" "}
                          {r.categoryStatus === "new" ? (
                            <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              New
                            </span>
                          ) : null}
                        </td>
                        <td className="px-3 py-2">
                          {r.brandName || "â€”"}{" "}
                          {r.brandStatus === "new" ? (
                            <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              New
                            </span>
                          ) : null}
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          â‚¹{Number.isFinite(r.retailPrice) ? r.retailPrice : 0} / â‚¹
                          {Number.isFinite(r.wholesalePrice) ? r.wholesalePrice : 0}
                        </td>
                        <td className="px-3 py-2 tabular-nums">{r.initialStock}</td>
                        <td className="px-3 py-2">
                          {r.error ? (
                            <span className="font-semibold text-error">{r.error}</span>
                          ) : (
                            <span className="font-semibold text-emerald-700">Valid</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={submitting || analysisStats.valid === 0}
              onClick={() => void handleImport()}
              className="rounded-lg bg-primary px-5 py-2.5 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-60"
            >
              {submitting
                ? "Importing..."
                : `Import ${analysisStats.valid} Valid Product(s)`}
            </button>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
