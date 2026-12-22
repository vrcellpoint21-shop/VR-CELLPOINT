"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { ImagePickerField } from "../../../shared/components/media/ImagePickerField";

interface BrandRow {
  id: string;
  name: string;
  slug: string;
  code: string;
  brandType: "OEM" | "Aftermarket";
  description: string;
  logoUrl: string | null;
  mobileImageUrl: string | null;
  isFeatured: boolean;
  isActive: boolean;
  isHomeTop?: boolean;
  homeOrder?: number | null;
  productCount: number;
}

function suggestBrandCode(name: string): string {
  return name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 20);
}

export function BrandsView() {
  const [brands, setBrands] = useState<BrandRow[]>([]);
  const [homeBrandIds, setHomeBrandIds] = useState<string[]>([]);
  const [showOnlyHomeTop, setShowOnlyHomeTop] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // Modal state (Add or Edit)
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<BrandRow | null>(null);
  const [name, setName] = useState("");
  const [brandType, setBrandType] = useState<"OEM" | "Aftermarket" | "">("");
  const [description, setDescription] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [mobileImageUrl, setMobileImageUrl] = useState("");
  const [showOnHome, setShowOnHome] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadBrands = async () => {
    try {
      const res = await fetch("/api/admin/brands");
      const json = (await res.json()) as {
        brands?: BrandRow[];
        homeBrandIds?: string[];
        error?: string;
      };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Unable to load brands." });
        return;
      }
      setBrands(json.brands ?? []);
      setHomeBrandIds(json.homeBrandIds ?? []);
    } catch {
      setFeedback({ type: "err", text: "Unable to load brands." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/brands")
      .then(async (res) => {
        const json = (await res.json()) as {
          brands?: BrandRow[];
          homeBrandIds?: string[];
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok) {
          setFeedback({ type: "err", text: json.error ?? "Unable to load brands." });
          return;
        }
        setBrands(json.brands ?? []);
        setHomeBrandIds(json.homeBrandIds ?? []);
      })
      .catch(() => {
        if (!cancelled) {
          setFeedback({ type: "err", text: "Unable to load brands." });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return brands.filter((b) => {
      if (showOnlyHomeTop && !b.isHomeTop) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.brandType.toLowerCase().includes(q)
      );
    });
  }, [brands, searchQuery, showOnlyHomeTop]);

  const homeTopBrands = useMemo(() => {
    const byId = new Map(brands.map((b) => [b.id, b]));
    return homeBrandIds
      .map((id) => byId.get(id))
      .filter((b): b is BrandRow => Boolean(b));
  }, [brands, homeBrandIds]);

  const openAddModal = () => {
    setEditingBrand(null);
    setName("");
    setBrandType("");
    setDescription("");
    setLogoUrl("");
    setMobileImageUrl("");
    setShowOnHome(false);
    setIsActive(true);
    setModalError(null);
    setModalOpen(true);
  };

  const openEditModal = (brand: BrandRow) => {
    setEditingBrand(brand);
    setName(brand.name);
    setBrandType(brand.brandType);
    setDescription(brand.description ?? "");
    setLogoUrl(brand.logoUrl ?? "");
    setMobileImageUrl(brand.mobileImageUrl ?? "");
    setShowOnHome(Boolean(brand.isHomeTop));
    setIsActive(brand.isActive);
    setModalError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingBrand(null);
    setModalError(null);
  };

  const handleSaveBrand = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setModalError("Brand name is required.");
      return;
    }
    if (!brandType) {
      setModalError("Please select a brand type.");
      return;
    }

    setSaving(true);
    setModalError(null);
    setFeedback(null);

    try {
      const isEdit = Boolean(editingBrand);
      const res = await fetch("/api/admin/brands", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(isEdit ? { id: editingBrand!.id } : {}),
          name: name.trim(),
          brandType,
          description: description.trim() || null,
          logoUrl: logoUrl.trim() || null,
          mobileImageUrl: mobileImageUrl.trim() || null,
          showOnHome,
          isActive,
          isFeatured: brandType === "OEM",
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setModalError(json.error ?? "Unable to save brand.");
        return;
      }

      setModalOpen(false);
      setEditingBrand(null);
      setFeedback({
        type: "ok",
        text: isEdit ? `Updated brand "${name.trim()}".` : `Added brand "${name.trim()}".`,
      });
      await loadBrands();
    } catch {
      setModalError("Network error saving brand.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (brand: BrandRow) => {
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/brands", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: brand.id,
          isActive: !brand.isActive,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Unable to update status." });
        return;
      }
      setFeedback({
        type: "ok",
        text: `${brand.name} ${!brand.isActive ? "activated" : "deactivated"}.`,
      });
      await loadBrands();
    } catch {
      setFeedback({ type: "err", text: "Network error updating brand status." });
    }
  };

  const handleDelete = async (brand: BrandRow) => {
    setFeedback(null);
    if (brand.productCount > 0) {
      setFeedback({
        type: "err",
        text: `Cannot delete "${brand.name}" because ${brand.productCount} product${
          brand.productCount === 1 ? " is" : "s are"
        } linked to it. Deactivate it instead.`,
      });
      return;
    }

    try {
      const res = await fetch(`/api/admin/brands?id=${encodeURIComponent(brand.id)}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Unable to delete brand." });
        return;
      }
      setFeedback({ type: "ok", text: `Deleted brand "${brand.name}".` });
      await loadBrands();
    } catch {
      setFeedback({ type: "err", text: "Network error deleting brand." });
    }
  };

  const handleToggleHomeTop = async (brand: BrandRow) => {
    setFeedback(null);
    const nextShow = !brand.isHomeTop;
    if (nextShow && homeBrandIds.length >= 8) {
      setFeedback({
        type: "err",
        text: "Maximum 8 brands can be selected for the Home Screen. Remove one first.",
      });
      return;
    }
    try {
      const res = await fetch("/api/admin/brands", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: brand.id,
          showOnHome: nextShow,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Unable to update Home Screen brands." });
        return;
      }
      setFeedback({
        type: "ok",
        text: nextShow
          ? `Added "${brand.name}" to Home Screen Top 8.`
          : `Removed "${brand.name}" from Home Screen Top 8.`,
      });
      await loadBrands();
    } catch {
      setFeedback({ type: "err", text: "Network error updating Home Screen brands." });
    }
  };

  return (
    <AdminShell searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <div className="flex flex-col gap-4">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <h1 className="text-[21px] font-semibold leading-tight text-slate-900">
              Spare Part Brands
            </h1>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Manage spare part manufacturers and brands.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="h-8 rounded-md bg-blue-600 px-3 text-[12px] font-medium text-white hover:bg-blue-700"
          >
            + Add Brand
          </button>
        </div>

        {feedback ? (
          <div
            className={`rounded-md border px-3 py-2 text-[13px] font-medium ${
              feedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {feedback.text}
          </div>
        ) : null}

        {/* Home Screen Top 8 Brands Bar */}
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-slate-900">
                Home Screen Top 8 Brands
              </span>
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 tabular-nums">
                {homeTopBrands.length} / 8 selected
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowOnlyHomeTop(false)}
                className={`rounded px-2.5 py-1 text-[12px] font-medium ${
                  !showOnlyHomeTop
                    ? "bg-blue-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                All Brands ({brands.length})
              </button>
              <button
                type="button"
                onClick={() => setShowOnlyHomeTop(true)}
                className={`rounded px-2.5 py-1 text-[12px] font-medium ${
                  showOnlyHomeTop
                    ? "bg-blue-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                Home Top 8 ({homeTopBrands.length})
              </button>
            </div>
          </div>
          {homeTopBrands.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {homeTopBrands.map((hb, idx) => (
                <span
                  key={hb.id}
                  className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50/70 px-2 py-1 text-[12px] font-medium text-blue-900"
                >
                  <span className="text-[11px] font-semibold text-blue-600">
                    #{idx + 1}
                  </span>
                  {hb.name}
                  <button
                    type="button"
                    onClick={() => void handleToggleHomeTop(hb)}
                    title={`Remove ${hb.name} from Home Screen`}
                    className="ml-0.5 rounded px-1 text-blue-500 hover:bg-blue-100 hover:text-blue-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1.5 text-[12px] text-slate-500">
              No Top 8 brands selected yet. Click &ldquo;+ Top 8&rdquo; on any brand below to display it in the Home Screen grid.
            </p>
          )}
        </div>

        {/* Compact Brands Table */}
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-slate-200 bg-slate-50/70">
              <tr>
                <th className="px-3 py-2.5 text-[12px] font-medium text-slate-600">
                  Brand Logo
                </th>
                <th className="px-3 py-2.5 text-[12px] font-medium text-slate-600">
                  Mobile Image
                </th>
                <th className="px-3 py-2.5 text-[12px] font-medium text-slate-600">
                  Brand Name
                </th>
                <th className="px-3 py-2.5 text-[12px] font-medium text-slate-600">
                  Brand Type
                </th>
                <th className="px-3 py-2.5 text-[12px] font-medium text-slate-600">
                  Home Screen
                </th>
                <th className="px-3 py-2.5 text-[12px] font-medium text-slate-600">
                  Linked Products
                </th>
                <th className="px-3 py-2.5 text-[12px] font-medium text-slate-600">
                  Status
                </th>
                <th className="px-3 py-2.5 text-right text-[12px] font-medium text-slate-600">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-3 py-6 text-center text-[13px] text-slate-500">
                    Loading brands...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-6 text-center text-[13px] text-slate-500">
                    No brands found. Click &ldquo;+ Add Brand&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/60">
                    <td className="px-3 py-2">
                      {b.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={b.logoUrl}
                          alt={b.name}
                          className="h-8 w-8 rounded-md border border-slate-200 bg-white object-contain p-0.5"
                        />
                      ) : (
                        <div className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-[10px] font-medium text-slate-400">
                          —
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {b.mobileImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={b.mobileImageUrl}
                          alt={`${b.name} mobile`}
                          className="h-9 w-9 rounded-md border border-slate-200 bg-white object-contain p-0.5"
                        />
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-[10px] font-medium text-slate-400">
                          —
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 text-[13px] font-medium text-slate-900">
                      {b.name}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium ${
                          b.brandType === "OEM"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {b.brandType}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => void handleToggleHomeTop(b)}
                        className={`rounded px-2 py-1 text-[11px] font-medium ${
                          b.isHomeTop
                            ? "bg-blue-600 text-white hover:bg-blue-700"
                            : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {b.isHomeTop ? `Top #${b.homeOrder}` : "+ Top 8"}
                      </button>
                    </td>
                    <td className="px-3 py-2 text-[13px] text-slate-700 tabular-nums">
                      {b.productCount}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium ${
                          b.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {b.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(b)}
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(b)}
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {b.isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(b)}
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-[12px] font-medium text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Add / Edit Brand Modal */}
        {modalOpen ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="brand-modal-title"
          >
            <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-lg border border-slate-200 bg-white p-4 sm:p-5 shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 id="brand-modal-title" className="text-[16px] font-semibold text-slate-900">
                  {editingBrand ? `Edit Brand — ${editingBrand.name}` : "Add Brand"}
                </h2>
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded px-2 py-1 text-[12px] text-slate-500 hover:bg-slate-100"
                >
                  Close
                </button>
              </div>

              <form onSubmit={(e) => void handleSaveBrand(e)} className="mt-4 flex flex-col gap-3">
                {modalError ? (
                  <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px] font-medium text-red-700">
                    {modalError}
                  </div>
                ) : null}

                <div>
                  <label className="mb-1 block text-[12px] font-medium text-slate-600">
                    Brand Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Samsung, Apple"
                    className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-[13px] text-slate-900 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-medium text-slate-600">
                    Brand Type
                  </label>
                  <select
                    value={brandType}
                    onChange={(e) => setBrandType(e.target.value as "OEM" | "Aftermarket" | "")}
                    className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-[13px] text-slate-900 outline-none focus:border-blue-500"
                  >
                    <option value="">Select Brand Type</option>
                    <option value="OEM">OEM</option>
                    <option value="Aftermarket">Aftermarket</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-medium text-slate-600">
                    Brand Logo
                  </label>
                  <ImagePickerField
                    minimal
                    value={logoUrl}
                    onChange={setLogoUrl}
                    searchQuery={name ? `${name} logo` : "mobile brand logo"}
                    placeholder="Paste logo URL or upload"
                    guideline="brand"
                    maxKb={512}
                    onError={(msg) => setModalError(msg)}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-medium text-slate-600">
                    Mobile Image (shown below Brand Logo on Home Screen)
                  </label>
                  <ImagePickerField
                    minimal
                    value={mobileImageUrl}
                    onChange={setMobileImageUrl}
                    searchQuery={name ? `${name} smartphone` : "smartphone"}
                    placeholder="Paste mobile image URL or upload"
                    guideline="brand"
                    maxKb={512}
                    onError={(msg) => setModalError(msg)}
                  />
                </div>

                {(logoUrl || mobileImageUrl) ? (
                  <div className="flex items-center gap-3 rounded-md border border-slate-200 bg-slate-50 p-2.5">
                    <div className="flex h-16 w-16 flex-col items-center justify-center gap-0.5 rounded-lg border border-slate-200 bg-white p-1">
                      {logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={logoUrl}
                          alt="Brand logo preview"
                          className="h-3.5 w-12 object-contain"
                        />
                      ) : null}
                      {mobileImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={mobileImageUrl}
                          alt="Mobile image preview"
                          className="h-9 w-12 object-contain"
                        />
                      ) : null}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Home Screen card preview (Brand Logo above, Mobile Image below)
                    </div>
                  </div>
                ) : null}

                <label className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50/70 px-3 py-2 text-[12px] text-slate-700">
                  <input
                    type="checkbox"
                    checked={showOnHome}
                    disabled={!showOnHome && homeBrandIds.length >= 8}
                    onChange={(e) => setShowOnHome(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:opacity-50"
                  />
                  <span className="font-medium">
                    Show on Home Screen (Top 8)
                  </span>
                  <span className="ml-auto text-[11px] text-slate-500 tabular-nums">
                    {homeBrandIds.length}/8 selected
                  </span>
                </label>

                <div>
                  <label className="mb-1 block text-[12px] font-medium text-slate-600">
                    Brand Description
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Optional supplier or quality notes..."
                    className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500"
                  />
                </div>

                <div className="mt-1 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="h-8 rounded-md border border-slate-200 bg-white px-3 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="h-8 rounded-md bg-blue-600 px-3 text-[12px] font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving ? "Saving..." : editingBrand ? "Save Changes" : "Create Brand"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : null}
      </div>
    </AdminShell>
  );
}
