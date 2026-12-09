"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { ImagePickerField } from "../../../shared/components/media/ImagePickerField";

interface BrandRow {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  isFeatured: boolean;
  isActive: boolean;
  productCount: number;
}

export function BrandsView() {
  const [brands, setBrands] = useState<BrandRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [brandName, setBrandName] = useState("");
  const [brandLogoUrl, setBrandLogoUrl] = useState("");
  const [editingBrandId, setEditingBrandId] = useState<string | null>(null);
  const [editingBrandLogo, setEditingBrandLogo] = useState("");
  const [isFeatured, setIsFeatured] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const loadBrands = async () => {
    const res = await fetch("/api/admin/brands");
    const json = (await res.json()) as { brands?: BrandRow[] };
    setBrands(json.brands ?? []);
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/brands")
      .then((res) => res.json() as Promise<{ brands?: BrandRow[] }>)
      .then((json) => {
        if (!cancelled) setBrands(json.brands ?? []);
      })
      .catch(() => {
        if (!cancelled) setFeedback({ type: "err", text: "Unable to load brands." });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    const active = brands.filter((b) => b.isActive).length;
    const oem = brands.filter((b) => b.isFeatured).length;
    const totalSkus = brands.reduce((sum, b) => sum + b.productCount, 0);
    return { active, oem, totalSkus };
  }, [brands]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return brands;
    return brands.filter(
      (b) => b.name.toLowerCase().includes(q) || b.slug.toLowerCase().includes(q)
    );
  }, [brands, searchQuery]);

  const handleCreateBrand = async (e: FormEvent) => {
    e.preventDefault();
    if (!brandName.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/brands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: brandName.trim(),
          isFeatured,
          logoUrl: brandLogoUrl.trim() || null,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Failed to create brand." });
        return;
      }
      setBrandName("");
      setBrandLogoUrl("");
      setShowAdd(false);
      setFeedback({ type: "ok", text: "Brand added successfully." });
      await loadBrands();
    } catch {
      setFeedback({ type: "err", text: "Network error creating brand." });
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (brand: BrandRow) => {
    setFeedback(null);
    const res = await fetch(`/api/admin/brands?id=${encodeURIComponent(brand.id)}`, {
      method: "DELETE",
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error ?? "Unable to update brand." });
      return;
    }
    setFeedback({ type: "ok", text: `${brand.name} deactivated.` });
    await loadBrands();
  };

  return (
    <AdminShell searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Spare Part Brands
            </h1>
            <p className="text-sm text-on-surface-variant">
              Manage OEM service packs, Foxconn assemblies, and certified aftermarket suppliers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAdd((p) => !p)}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary"
          >
            {showAdd ? "Close Form" : "+ Add Brand"}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs font-medium text-on-surface-variant">Active Brands</p>
            <p className="mt-1 font-display text-2xl font-bold text-on-surface tabular-nums">
              {stats.active}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs font-medium text-on-surface-variant">OEM / Featured Packs</p>
            <p className="mt-1 font-display text-2xl font-bold text-primary tabular-nums">
              {stats.oem}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 shadow-sm">
            <p className="text-xs font-medium text-on-surface-variant">Total Linked SKUs</p>
            <p className="mt-1 font-display text-2xl font-bold text-on-surface tabular-nums">
              {stats.totalSkus}
            </p>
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

        {showAdd ? (
          <form
            onSubmit={(e) => void handleCreateBrand(e)}
            className="rounded-xl border border-primary/30 bg-surface p-5 shadow-sm flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-end gap-4">
              <label className="flex flex-1 min-w-[220px] flex-col gap-1 text-xs font-semibold text-on-surface">
                Brand / Supplier Name
                <input
                  type="text"
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="e.g. Samsung Service Pack"
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                />
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-on-surface py-2">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="rounded border-outline-variant text-primary"
                />
                Featured OEM Supplier
              </label>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-primary px-5 py-2 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Brand"}
              </button>
            </div>
            <ImagePickerField
              value={brandLogoUrl}
              onChange={setBrandLogoUrl}
              searchQuery={brandName ? `${brandName} logo` : "mobile brand logo"}
              placeholder="Brand logo URL, drag & drop, or upload"
              recommendedText="Recommended: 200 Ã— 200 px (1:1 square, max 512 KB) â€¢ Drag & drop or Search Google"
              maxKb={512}
              onError={(msg) => setFeedback({ type: "err", text: msg })}
            />
          </form>
        ) : null}

        <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface shadow-sm">
          {loading ? (
            <div className="p-8 text-center text-sm text-on-surface-variant">
              Loading brands...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-on-surface">No brands found</p>
              <p className="mt-1 text-xs text-on-surface-variant">
                Click &ldquo;+ Add Brand&rdquo; to register an OEM or aftermarket supplier.
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Brand</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Tier</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Linked SKUs</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Status</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {b.logoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={b.logoUrl}
                            alt={b.name}
                            className="h-9 w-9 rounded-lg border border-outline-variant bg-surface object-contain p-0.5"
                          />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-container font-headline text-xs font-bold text-on-primary-container">
                            {b.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-semibold text-on-surface">{b.name}</p>
                          <p className="font-mono text-xs text-on-surface-variant">{b.slug}</p>
                        </div>
                      </div>
                      {editingBrandId === b.id ? (
                        <div className="mt-2 space-y-2">
                          <ImagePickerField
                            compact
                            value={editingBrandLogo}
                            onChange={setEditingBrandLogo}
                            searchQuery={`${b.name} logo`}
                            placeholder={`Logo URL or drag & drop for ${b.name}...`}
                            maxKb={512}
                            onError={(msg) => setFeedback({ type: "err", text: msg })}
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingBrandId(null)}
                              className="rounded-md border border-outline-variant px-2.5 py-1 text-[11px] font-semibold"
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
                                    logoUrl: editingBrandLogo.trim() || null,
                                  }),
                                });
                                if (res.ok) {
                                  setEditingBrandId(null);
                                  setFeedback({ type: "ok", text: `Updated logo for ${b.name}.` });
                                  await loadBrands();
                                }
                              }}
                              className="rounded-md bg-primary px-2.5 py-1 text-[11px] font-semibold text-on-primary"
                            >
                              Save Logo
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-on-surface">
                      {b.isFeatured ? "OEM / Featured" : "Certified Aftermarket"}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold tabular-nums">
                      {b.productCount}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${
                          b.isActive
                            ? "bg-success-container text-on-success-container"
                            : "bg-error-container text-on-error-container"
                        }`}
                      >
                        {b.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBrandId(editingBrandId === b.id ? null : b.id);
                            setEditingBrandLogo(b.logoUrl ?? "");
                          }}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          {b.logoUrl ? "Edit Logo" : "+ Add Logo"}
                        </button>
                        {b.isActive ? (
                          <button
                            type="button"
                            onClick={() => void handleDeactivate(b)}
                            className="text-xs font-semibold text-error hover:underline"
                          >
                            Deactivate
                          </button>
                        ) : (
                          <span className="text-xs text-on-surface-variant">Archived</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
