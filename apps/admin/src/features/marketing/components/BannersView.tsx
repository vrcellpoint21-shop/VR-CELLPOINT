"use client";

import { FormEvent, useEffect, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { ImagePickerField } from "../../../shared/components/media/ImagePickerField";

type BannerPlacement =
  | "HERO_CAROUSEL"
  | "DEAL_STRIP"
  | "MID_SHOWCASE"
  | "SPOTLIGHT"
  | "BOTTOM_PROMO";

const BANNER_LAYERS: Array<{
  value: BannerPlacement;
  label: string;
  sizeLabel: string;
  aspectLabel: string;
}> = [
  {
    value: "HERO_CAROUSEL",
    label: "Layer 1 â€¢ Hero Carousel (Top)",
    sizeLabel: "1200 Ã— 540 px",
    aspectLabel: "20:9 landscape (Hero Carousel)",
  },
  {
    value: "DEAL_STRIP",
    label: "Layer 2 â€¢ Offer Strip (Below Categories)",
    sizeLabel: "1200 Ã— 260 px",
    aspectLabel: "Wide slim strip (Below Categories)",
  },
  {
    value: "MID_SHOWCASE",
    label: "Layer 3 â€¢ Mid-Page Showcase",
    sizeLabel: "1200 Ã— 480 px",
    aspectLabel: "5:2 landscape (Mid Showcase)",
  },
  {
    value: "SPOTLIGHT",
    label: "Layer 4 â€¢ Spotlight Cards (Slider)",
    sizeLabel: "880 Ã— 528 px",
    aspectLabel: "5:3 card (Horizontal Spotlight)",
  },
  {
    value: "BOTTOM_PROMO",
    label: "Layer 5 â€¢ Bottom Promo Banner",
    sizeLabel: "1200 Ã— 450 px",
    aspectLabel: "8:3 landscape (Bottom Promo)",
  },
];

const LAYER_LABELS: Record<BannerPlacement, string> = {
  HERO_CAROUSEL: "Layer 1 â€¢ Hero",
  DEAL_STRIP: "Layer 2 â€¢ Strip",
  MID_SHOWCASE: "Layer 3 â€¢ Mid Showcase",
  SPOTLIGHT: "Layer 4 â€¢ Spotlight",
  BOTTOM_PROMO: "Layer 5 â€¢ Bottom",
};

interface BannerRow {
  id: string;
  title: string;
  subtitle: string | null;
  badgeText: string | null;
  imageUrl: string;
  targetType: string | null;
  targetValue: string | null;
  placement?: BannerPlacement;
  sortOrder: number;
  isActive: boolean;
}

export function BannersView() {
  const [banners, setBanners] = useState<BannerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [badgeText, setBadgeText] = useState("NEW");
  const [imageUrl, setImageUrl] = useState("/icon.png");
  const [targetType, setTargetType] = useState("CATEGORY");
  const [targetValue, setTargetValue] = useState("Displays");
  const [placement, setPlacement] = useState<BannerPlacement>("HERO_CAROUSEL");
  const [sortOrder, setSortOrder] = useState("1");

  const [editTitle, setEditTitle] = useState("");
  const [editTargetValue, setEditTargetValue] = useState("");
  const [editPlacement, setEditPlacement] = useState<BannerPlacement>("HERO_CAROUSEL");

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
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          subtitle: subtitle || null,
          badgeText: badgeText || null,
          imageUrl,
          targetType,
          targetValue: targetValue || null,
          placement,
          sortOrder: Number(sortOrder) || 0,
          isActive: true,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Failed to create banner." });
        return;
      }
      setTitle("");
      setSubtitle("");
      setShowCreate(false);
      setFeedback({ type: "ok", text: "Banner created in PostgreSQL." });
      await loadBanners();
    } catch {
      setFeedback({ type: "err", text: "Network error creating banner." });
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

  const handleSaveEdit = async (id: string) => {
    setFeedback(null);
    const res = await fetch("/api/admin/banners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        title: editTitle,
        targetValue: editTargetValue || null,
        placement: editPlacement,
      }),
    });
    if (res.ok) {
      setEditingId(null);
      setFeedback({ type: "ok", text: "Banner updated." });
      await loadBanners();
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

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Banner Management
            </h1>
            <p className="text-sm text-on-surface-variant">
              Create, schedule, and assign promotional banners across all 5 Flipkart-style mobile home layers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((p) => !p)}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary"
          >
            {showCreate ? "Close Form" : "+ Add Banner"}
          </button>
        </div>

        {feedback && (
          <div
            className={`rounded-lg border px-4 py-3 text-xs font-medium ${
              feedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {showCreate && (
          <form
            onSubmit={handleCreate}
            className="grid gap-4 rounded-xl border border-outline-variant bg-surface p-5 sm:grid-cols-3"
          >
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Banner Headline"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs sm:col-span-2"
            />
            <input
              value={badgeText}
              onChange={(e) => setBadgeText(e.target.value)}
              placeholder="Badge (e.g. B2B OFFER)"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
            />
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Subtitle / promo text"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs sm:col-span-2"
            />
            <div className="sm:col-span-3 space-y-1.5">
              {(() => {
                const activeLayer =
                  BANNER_LAYERS.find((l) => l.value === placement) ??
                  BANNER_LAYERS[0];
                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-on-surface">
                        Banner Image (Full-Bleed in Mobile App)
                      </p>
                      <span className="rounded-full bg-primary-container px-2.5 py-0.5 text-[11px] font-bold text-on-primary-container tabular-nums">
                        Recommended: {activeLayer.sizeLabel} â€¢ {activeLayer.aspectLabel}
                      </span>
                    </div>
                    <ImagePickerField
                      value={imageUrl}
                      onChange={(next) => {
                        setImageUrl(next);
                        setFeedback(null);
                      }}
                      searchQuery={title.trim() || "mobile spare parts banner"}
                      placeholder="Image URL (https://...) or drag & drop banner image"
                      recommendedText={`Exact Size for ${activeLayer.label}: ${activeLayer.sizeLabel} (${activeLayer.aspectLabel}, HD WebP max 800 KB)`}
                      maxKb={800}
                      previewAspect="banner"
                      onError={(msg) => setFeedback({ type: "err", text: msg })}
                    />
                  </>
                );
              })()}
            </div>
            <select
              value={targetType}
              onChange={(e) => setTargetType(e.target.value)}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
            >
              <option value="CATEGORY">Category</option>
              <option value="PRODUCT">Product SKU</option>
              <option value="B2B">B2B Portal</option>
            </select>
            <input
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              placeholder="Target (e.g. Displays)"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
            />
            <select
              value={placement}
              onChange={(e) => setPlacement(e.target.value as BannerPlacement)}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs font-semibold text-on-surface"
            >
              {BANNER_LAYERS.map((layer) => (
                <option key={layer.value} value={layer.value}>
                  {layer.label}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                placeholder="Order"
                className="w-24 rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={saving}
                className="flex-1 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary"
              >
                {saving ? "Saving..." : "Save Banner"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="rounded-xl border border-outline-variant bg-surface p-8 text-center text-xs text-on-surface-variant">
            Loading banners...
          </div>
        ) : banners.length === 0 ? (
          <div className="rounded-xl border border-outline-variant bg-surface p-8 text-center text-xs text-on-surface-variant">
            No banners created yet. Click &quot;+ Add Banner&quot; to publish one.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {banners.map((banner) => {
              const isEditing = editingId === banner.id;
              return (
                <article
                  key={banner.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-outline-variant bg-surface p-5 shadow-sm"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-primary-container px-2.5 py-0.5 text-[11px] font-semibold text-on-primary-container">
                          Slot #{banner.sortOrder} {banner.badgeText ? `Â· ${banner.badgeText}` : ""}
                        </span>
                        <span className="rounded-full bg-surface-container-high px-2.5 py-0.5 text-[10px] font-semibold text-on-surface-variant">
                          {LAYER_LABELS[banner.placement ?? "HERO_CAROUSEL"]}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(banner)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          banner.isActive
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {banner.isActive ? "Active" : "Paused"}
                      </button>
                    </div>

                    {isEditing ? (
                      <div className="space-y-2 pt-1">
                        <input
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full rounded-lg border border-outline-variant px-3 py-1.5 text-xs"
                        />
                        <input
                          value={editTargetValue}
                          onChange={(e) => setEditTargetValue(e.target.value)}
                          placeholder="Target value"
                          className="w-full rounded-lg border border-outline-variant px-3 py-1.5 text-xs"
                        />
                        <select
                          value={editPlacement}
                          onChange={(e) =>
                            setEditPlacement(e.target.value as BannerPlacement)
                          }
                          className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 text-xs font-semibold"
                        >
                          {BANNER_LAYERS.map((layer) => (
                            <option key={layer.value} value={layer.value}>
                              {layer.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <>
                        {banner.imageUrl ? (
                          <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={banner.imageUrl}
                              alt={banner.title}
                              className="aspect-[8/3] w-full max-h-32 object-cover"
                            />
                          </div>
                        ) : null}
                        <h2 className="text-sm font-bold text-on-surface">
                          {banner.title}
                        </h2>
                        {banner.subtitle && (
                          <p className="text-xs text-on-surface-variant">
                            {banner.subtitle}
                          </p>
                        )}
                        <p className="text-[11px] text-on-surface-variant">
                          Target: {banner.targetType ?? "CATEGORY"} â†’{" "}
                          {banner.targetValue ?? "All"}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-outline-variant pt-3">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border border-outline-variant px-3 py-1 text-xs font-semibold"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(banner.id)}
                          className="rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-on-primary"
                        >
                          Save
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(banner.id);
                            setEditTitle(banner.title);
                            setEditTargetValue(banner.targetValue ?? "");
                            setEditPlacement(banner.placement ?? "HERO_CAROUSEL");
                          }}
                          className="rounded-lg border border-outline-variant px-3 py-1 text-xs font-semibold hover:border-primary"
                        >
                          Edit
                        </button>
                        {confirmDeleteId === banner.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-outline-variant px-2.5 py-1 text-xs font-semibold"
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
      </div>
    </AdminShell>
  );
}
