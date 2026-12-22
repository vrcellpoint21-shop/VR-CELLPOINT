"use client";

import { Plus } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { AdminModal } from "../../../shared/components/ui/AdminModal";
import { AdminPageHeader } from "../../../shared/components/ui/AdminPageHeader";
import { AdminToast } from "../../../shared/components/ui/AdminToast";
import { ActionInfoMenu } from "../../../shared/components/ui/ActionInfoMenu";
import { TableSkeleton } from "../../../shared/components/ui/TableSkeleton";
import { ImagePickerField } from "../../../shared/components/media/ImagePickerField";

interface MobileBrandGroup {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  mobileImageUrl?: string | null;
  isActive: boolean;
}

export function MobileModelsView() {
  const [brands, setBrands] = useState<MobileBrandGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");

  // Add / Edit Brand Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formLogoUrl, setFormLogoUrl] = useState("");
  const [formMobileImageUrl, setFormMobileImageUrl] = useState("");
  const [formActive, setFormActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const res = await fetch("/api/admin/models");
      const json = (await res.json()) as {
        mobileBrands?: MobileBrandGroup[];
        error?: string;
      };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Unable to load mobile brands." });
        return;
      }
      setBrands(json.mobileBrands ?? []);
    } catch {
      setFeedback({ type: "err", text: "Unable to load mobile brands." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredBrands = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return brands.filter((b) => {
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" ? b.isActive : !b.isActive);
      const matchesQuery = !q || b.name.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [brands, searchQuery, statusFilter]);

  const openAddBrand = () => {
    setEditingId(null);
    setFormName("");
    setFormLogoUrl("");
    setFormMobileImageUrl("");
    setFormActive(true);
    setModalError(null);
    setModalOpen(true);
  };

  const openEditBrand = (brand: MobileBrandGroup) => {
    setEditingId(brand.id);
    setFormName(brand.name);
    setFormLogoUrl(brand.logoUrl ?? "");
    setFormMobileImageUrl(brand.mobileImageUrl ?? "");
    setFormActive(brand.isActive);
    setModalError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingId(null);
    setModalError(null);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setModalError("Brand name is required.");
      return;
    }

    setSaving(true);
    setModalError(null);
    setFeedback(null);

    try {
      const isEdit = Boolean(editingId);
      const res = await fetch("/api/admin/models", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "brand",
          ...(isEdit ? { id: editingId } : {}),
          name: formName.trim(),
          logoUrl: formLogoUrl.trim() || null,
          mobileImageUrl: formMobileImageUrl.trim() || null,
          isActive: formActive,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setModalError(json.error ?? "Unable to save mobile brand.");
        return;
      }

      setModalOpen(false);
      setEditingId(null);
      setFeedback({
        type: "ok",
        text: `${isEdit ? "Updated" : "Added"} "${formName.trim()}".`,
      });
      await loadData();
    } catch {
      setModalError("Network error saving mobile brand.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (brand: MobileBrandGroup) => {
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/models", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "brand",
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
      await loadData();
    } catch {
      setFeedback({ type: "err", text: "Network error updating status." });
    }
  };

  const handleDelete = async (brand: MobileBrandGroup) => {
    if (!window.confirm(`Delete mobile brand "${brand.name}"?`)) return;
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/models?kind=brand&id=${encodeURIComponent(brand.id)}`,
        { method: "DELETE" }
      );
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error ?? `Unable to delete ${brand.name}.`,
        });
        return;
      }
      setFeedback({ type: "ok", text: `Deleted "${brand.name}".` });
      await loadData();
    } catch {
      setFeedback({ type: "err", text: "Network error deleting mobile brand." });
    }
  };

  return (
    <AdminShell>
      <div className="flex flex-col gap-5">
        <AdminPageHeader
          title="Mobile Brands"
          subtitle="Manage mobile brands, brand logos, and featured mobile device images."
          actions={
            <button
              type="button"
              onClick={openAddBrand}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-semibold text-white shadow-xs transition hover:bg-secondary active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Mobile Brand</span>
            </button>
          }
        />

        <AdminToast
          feedback={feedback}
          onDismiss={() => setFeedback(null)}
        />

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search mobile brands..."
              className="h-9 w-full max-w-xs rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-primary"
            />
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "ALL" | "ACTIVE" | "INACTIVE")
              }
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 outline-none focus:border-primary"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
            </select>
          </div>
          <span className="text-xs font-medium text-slate-500">
            {filteredBrands.length} {filteredBrands.length === 1 ? "brand" : "brands"}
          </span>
        </div>

        {/* Mobile Brands Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Mobile Brand
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Mobile Image
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Status
                  </th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <TableSkeleton rows={6} columns={4} />
                ) : filteredBrands.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-10 text-center text-sm text-slate-500"
                    >
                      No mobile brands found.
                    </td>
                  </tr>
                ) : (
                  filteredBrands.map((brand) => (
                    <tr key={brand.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {brand.logoUrl ? (
                            <img
                              src={brand.logoUrl}
                              alt={brand.name}
                              className="h-9 w-9 rounded-lg border border-slate-200 bg-white object-contain p-1"
                            />
                          ) : (
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-500">
                              {brand.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <span className="text-sm font-semibold text-slate-900">
                            {brand.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {brand.mobileImageUrl ? (
                          <img
                            src={brand.mobileImageUrl}
                            alt={`${brand.name} device`}
                            className="h-10 w-10 rounded-lg border border-slate-200 bg-white object-contain p-0.5"
                          />
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(brand)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            brand.isActive
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}
                        >
                          {brand.isActive ? "Active" : "Inactive"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ActionInfoMenu
                          label={`Actions for ${brand.name}`}
                          items={[
                            {
                              label: "Edit",
                              onClick: () => openEditBrand(brand),
                            },
                            {
                              label: brand.isActive ? "Deactivate" : "Activate",
                              onClick: () => void handleToggleStatus(brand),
                            },
                            {
                              label: "Delete",
                              tone: "danger",
                              dividerBefore: true,
                              onClick: () => void handleDelete(brand),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add / Edit Brand Modal */}
      {modalOpen ? (
        <AdminModal
          open={modalOpen}
          onClose={closeModal}
          title={editingId ? "Edit Mobile Brand" : "Add Mobile Brand"}
          subtitle="Upload the brand logo and featured mobile image."
        >
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            {modalError ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {modalError}
              </div>
            ) : null}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Brand Name *
              </label>
              <input
                type="text"
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Samsung, Apple, Redmi"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Brand Logo
              </label>
              <ImagePickerField
                value={formLogoUrl}
                onChange={setFormLogoUrl}
                guideline="brand"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Mobile Device Image (Home Screen)
              </label>
              <ImagePickerField
                value={formMobileImageUrl}
                onChange={setFormMobileImageUrl}
                guideline="brand"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={closeModal}
                className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 rounded-lg bg-primary px-5 text-xs font-semibold text-white hover:bg-secondary disabled:opacity-60"
              >
                {saving ? "Saving..." : editingId ? "Save Changes" : "Add Brand"}
              </button>
            </div>
          </form>
        </AdminModal>
      ) : null}
    </AdminShell>
  );
}
