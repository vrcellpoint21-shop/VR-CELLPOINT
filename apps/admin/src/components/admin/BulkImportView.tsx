"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminShell } from "./AdminShell";

interface SelectOption {
  id: string;
  name: string;
}

export function BulkImportView() {
  const [categories, setCategories] = useState<SelectOption[]>([]);
  const [brands, setBrands] = useState<SelectOption[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [csvText, setCsvText] = useState(
    "sku,name,retailPrice,wholesalePrice,initialStock\n"
  );
  const [submitting, setSubmitting] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
        setErrorMsg("Unable to load categories/brands.");
      });
  }, []);

  const handleImport = async () => {
    setErrorMsg(null);
    setResultMsg(null);
    if (!categoryId || !brandId) {
      setErrorMsg("Select a target category and brand first.");
      return;
    }

    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const dataLines = lines[0]?.toLowerCase().startsWith("sku,")
      ? lines.slice(1)
      : lines;

    if (dataLines.length === 0) {
      setErrorMsg("Paste at least one CSV product row.");
      return;
    }

    const rows = dataLines.map((line) => {
      const [sku = "", name = "", retailPrice = "0", wholesalePrice = "0", initialStock = "0"] =
        line.split(",").map((s) => s.trim());
      return {
        sku,
        name,
        categoryId,
        brandId,
        retailPrice: Number(retailPrice),
        wholesalePrice: Number(wholesalePrice),
        initialStock: Number(initialStock),
      };
    });

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/products/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });
      const json = (await res.json()) as {
        createdCount?: number;
        errors?: string[];
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(json.error ?? "Import failed.");
        return;
      }
      setResultMsg(
        `Imported ${json.createdCount ?? 0} product(s).${
          json.errors && json.errors.length > 0
            ? ` Skipped: ${json.errors.join(" | ")}`
            : ""
        }`
      );
    } catch {
      setErrorMsg("Network error during CSV import.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Bulk CSV Product Import
            </h1>
            <p className="text-sm text-on-surface-variant">
              Paste CSV rows (`sku,name,retailPrice,wholesalePrice,initialStock`) to create products and inventory in bulk.
            </p>
          </div>
          <Link
            href="/products"
            className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-xs font-semibold text-on-surface hover:border-primary"
          >
            ← Back to Products
          </Link>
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
              Target Category
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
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
              Target Brand
              <select
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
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

          <textarea
            rows={8}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low p-3 font-mono text-xs text-on-surface"
          />

          <div className="flex justify-end">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleImport()}
              className="rounded-lg bg-primary px-5 py-2.5 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-60"
            >
              {submitting ? "Importing..." : "Run Bulk Import"}
            </button>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
