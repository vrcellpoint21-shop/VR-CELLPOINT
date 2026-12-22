"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { AdminPageHeader } from "../../../shared/components/ui/AdminPageHeader";
import { AdminToast } from "../../../shared/components/ui/AdminToast";
import { ImagePickerField } from "../../../shared/components/media/ImagePickerField";
import { BannerCropModal } from "./BannerCropModal";

interface BannerRow {
  id: string;
  title: string;
  imageUrl: string;
  isActive: boolean;
}

export function BannersView() {
  const [banners, setBanners] = useState<BannerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [replaceImageUrl, setReplaceImageUrl] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [imageUrl, setImageUrl] = useState("");
  const [cropTarget, setCropTarget] = useState<{
    mode: "create" | "replace" | "edit";
    bannerId?: string;
    sourceUrl: string;
    isObjectUrl?: boolean;
  } | null>(null);

  const loadBanners = async () => {
    const res = await fetch("/api/admin/banners");
    const json = (await res.json()) as { banners?: BannerRow[]; error?: string };
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error ?? "Unable to load banners." });
      return;
    }
    setBanners(json.banners ?? []);
  };

  useEffect(() => {
    fetch("/api/admin/banners")
      .then(async (res) => {
        const json = (await res.json()) as {
          banners?: BannerRow[];
          error?: string;
        };
        if (!res.ok) {
          setFeedback({
            type: "err",
            text: json.error ?? "Unable to load banners.",
          });
          return;
        }
        setBanners(json.banners ?? []);
      })
      .catch(() => {
        setFeedback({ type: "err", text: "Network error loading banners." });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!imageUrl.trim()) {
      setFeedback({ type: "err", text: "Please upload or select a banner image." });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Banner",
          imageUrl: imageUrl.trim(),
          placement: "HERO_CAROUSEL",
          isActive: true,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Failed to save banner." });
        return;
      }
      setImageUrl("");
      setFeedback({ type: "ok", text: "Banner created." });
      await loadBanners();
    } catch {
      setFeedback({ type: "err", text: "Network error saving banner." });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (banner: BannerRow) => {
    setFeedback(null);
    const res = await fetch("/api/admin/banners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: banner.id, isActive: !banner.isActive }),
    });
    if (res.ok) {
      await loadBanners();
    }
  };

  const handleSaveReplace = async (id: string) => {
    if (!replaceImageUrl.trim()) {
      setFeedback({ type: "err", text: "Please select a replacement banner image." });
      return;
    }
    setFeedback(null);
    const res = await fetch("/api/admin/banners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        imageUrl: replaceImageUrl.trim(),
      }),
    });
    if (res.ok) {
      setReplacingId(null);
      setReplaceImageUrl("");
      setFeedback({ type: "ok", text: "Banner updated." });
      await loadBanners();
    } else {
      setFeedback({ type: "err", text: "Failed to update banner." });
    }
  };

  const handleDelete = async (id: string) => {
    setFeedback(null);
    const res = await fetch(`/api/admin/banners?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setFeedback({ type: "ok", text: "Banner deleted." });
      await loadBanners();
    }
  };

  const closeCropModal = () => {
    if (cropTarget?.isObjectUrl && cropTarget.sourceUrl) {
      URL.revokeObjectURL(cropTarget.sourceUrl);
    }
    setCropTarget(null);
  };

  const handleSelectCropFile = (
    e: ChangeEvent<HTMLInputElement>,
    mode: "create" | "replace",
    bannerId?: string
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFeedback({ type: "err", text: "Please select a valid image file." });
      return;
    }
    const objUrl = URL.createObjectURL(file);
    setFeedback(null);
    setCropTarget({
      mode,
      bannerId,
      sourceUrl: objUrl,
      isObjectUrl: true,
    });
  };

  const handleCroppedResult = async (uploadedUrl: string) => {
    const target = cropTarget;
    closeCropModal();
    if (!target) return;

    if (target.mode === "create") {
      setImageUrl(uploadedUrl);
      setFeedback({
        type: "ok",
        text: "Banner cropped (1920 × 920 px). Click \"Save Banner\" to post it.",
      });
      return;
    }

    if (target.mode === "replace") {
      setReplaceImageUrl(uploadedUrl);
      setFeedback({
        type: "ok",
        text: "Replacement banner cropped (1920 × 920 px). Click \"Save Banner\" to update.",
      });
      return;
    }

    if (target.mode === "edit" && target.bannerId) {
      const res = await fetch("/api/admin/banners", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: target.bannerId,
          imageUrl: uploadedUrl,
        }),
      });
      if (res.ok) {
        setFeedback({ type: "ok", text: "Banner cropped and updated." });
        await loadBanners();
      } else {
        setFeedback({ type: "err", text: "Failed to update cropped banner." });
      }
    }
  };

  return (
    <AdminShell>
      <div className="space-y-5">
        <AdminPageHeader
          title="Banner Management"
          subtitle="Upload, replace, crop, or delete promotional banners (1920 × 920 px, ~2:1 mobile fit)."
        />

        <AdminToast feedback={feedback} onDismiss={() => setFeedback(null)} />

        {/* Simplified Banner Image Upload Form */}
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] font-semibold text-slate-900">
              Banner Image Upload
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="cursor-pointer rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100">
                Upload &amp; Crop (Zoom)
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={(e) => handleSelectCropFile(e, "create")}
                  className="hidden"
                />
              </label>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
                1920 × 920 px (~2:1)
              </span>
            </div>
          </div>

          <ImagePickerField
            value={imageUrl}
            onChange={(next) => {
              setImageUrl(next);
              setFeedback(null);
            }}
            searchQuery="mobile spare parts banner"
            placeholder="Upload banner image or paste image URL"
            guideline="banner"
            maxKb={800}
            previewAspect="banner"
            onError={(msg) => setFeedback({ type: "err", text: msg })}
          />

          <div className="flex items-center justify-end gap-2">
            {imageUrl.trim() ? (
              <button
                type="button"
                onClick={() =>
                  setCropTarget({
                    mode: "create",
                    sourceUrl: imageUrl.trim(),
                  })
                }
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-blue-400 hover:text-blue-700"
              >
                Crop &amp; Zoom
              </button>
            ) : null}
            <button
              type="submit"
              disabled={saving || !imageUrl.trim()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Banner"}
            </button>
          </div>
        </form>

        {/* Existing Banners */}
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            Loading banners...
          </div>
        ) : banners.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            No banners uploaded yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {banners.map((banner) => {
              const isReplacing = replacingId === banner.id;
              return (
                <article
                  key={banner.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-500">
                        1920 × 920 px (~2:1)
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(banner)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          banner.isActive
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {banner.isActive ? "Active" : "Paused"}
                      </button>
                    </div>

                    {isReplacing ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-end gap-2">
                          <label className="cursor-pointer rounded border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100">
                            Upload &amp; Crop (Zoom)
                            <input
                              type="file"
                              accept="image/jpeg,image/jpg,image/png,image/webp"
                              onChange={(e) => handleSelectCropFile(e, "replace", banner.id)}
                              className="hidden"
                            />
                          </label>
                          {replaceImageUrl.trim() ? (
                            <button
                              type="button"
                              onClick={() =>
                                setCropTarget({
                                  mode: "replace",
                                  bannerId: banner.id,
                                  sourceUrl: replaceImageUrl.trim(),
                                })
                              }
                              className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-400"
                            >
                              Crop &amp; Zoom
                            </button>
                          ) : null}
                        </div>
                        <ImagePickerField
                          value={replaceImageUrl}
                          onChange={setReplaceImageUrl}
                          searchQuery="mobile spare parts banner"
                          placeholder="Upload replacement banner image"
                          guideline="banner"
                          maxKb={800}
                          previewAspect="banner"
                          onError={(msg) => setFeedback({ type: "err", text: msg })}
                        />
                      </div>
                    ) : banner.imageUrl ? (
                      <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={banner.imageUrl}
                          alt="Banner"
                          className="aspect-[1920/920] w-full object-cover"
                        />
                      </div>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
                    {isReplacing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setReplacingId(null);
                            setReplaceImageUrl("");
                          }}
                          className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSaveReplace(banner.id)}
                          className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                          Save Banner
                        </button>
                      </>
                    ) : (
                      <>
                        {banner.imageUrl ? (
                          <button
                            type="button"
                            onClick={() =>
                              setCropTarget({
                                mode: "edit",
                                bannerId: banner.id,
                                sourceUrl: banner.imageUrl,
                              })
                            }
                            className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-blue-400 hover:text-blue-700"
                          >
                            Crop / Zoom
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => {
                            setReplacingId(banner.id);
                            setReplaceImageUrl(banner.imageUrl);
                          }}
                          className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-blue-400"
                        >
                          Replace
                        </button>
                        {confirmDeleteId === banner.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                void handleDelete(banner.id);
                              }}
                              className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                            >
                              Confirm Delete
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(banner.id)}
                            className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            Delete
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <BannerCropModal
          open={Boolean(cropTarget)}
          sourceUrl={cropTarget?.sourceUrl ?? ""}
          submitLabel={
            cropTarget?.mode === "edit"
              ? "Crop & Update Banner"
              : "Apply Crop & Upload"
          }
          onClose={closeCropModal}
          onCropped={(url) => void handleCroppedResult(url)}
          onError={(msg) => setFeedback({ type: "err", text: msg })}
        />
      </div>
    </AdminShell>
  );
}
