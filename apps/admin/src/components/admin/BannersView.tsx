"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "./AdminShell";

interface BannerSlot {
  id: string;
  slotLabel: string;
  title: string;
  audience: string;
  targetCategory: string;
  active: boolean;
}

const DEFAULT_SLOTS: BannerSlot[] = [
  {
    id: "slot-1",
    slotLabel: "Live • Slot 1",
    title: "Original OLED Displays & OEM Batteries",
    audience: "B2C Retail & B2B Wholesale",
    targetCategory: "Displays",
    active: true,
  },
  {
    id: "slot-2",
    slotLabel: "Scheduled • Slot 2",
    title: "B2B Bulk Battery Week — Extra 12% Off",
    audience: "Approved B2B Partners",
    targetCategory: "Batteries",
    active: false,
  },
];

export function BannersView() {
  const [slots, setSlots] = useState<BannerSlot[]>(DEFAULT_SLOTS);
  const [activeCoupons, setActiveCoupons] = useState(0);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftAudience, setDraftAudience] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/promotions")
      .then((res) => res.json() as Promise<{ coupons?: Array<{ isActive: boolean }> }>)
      .then((json) => {
        if (!cancelled) {
          setActiveCoupons((json.coupons ?? []).filter((c) => c.isActive).length);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveSlot = (slotId: string) => {
    setSlots((prev) =>
      prev.map((s) =>
        s.id === slotId
          ? {
              ...s,
              title: draftTitle.trim() || s.title,
              audience: draftAudience.trim() || s.audience,
            }
          : s
      )
    );
    setEditingSlotId(null);
  };

  const toggleLive = (slotId: string) => {
    setSlots((prev) =>
      prev.map((s) =>
        s.id === slotId
          ? {
              ...s,
              active: !s.active,
              slotLabel: !s.active ? "Live" : "Paused",
            }
          : s
      )
    );
  };

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Mobile Home Banners
            </h1>
            <p className="text-sm text-on-surface-variant">
              Configure hero banners, B2B/B2C audience targeting, and deep-link destinations ({activeCoupons} active coupons linked).
            </p>
          </div>
        </div>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {slots.map((slot) => (
            <article
              key={slot.id}
              className="rounded-xl border border-outline-variant bg-surface overflow-hidden shadow-sm flex flex-col"
            >
              <div className="relative bg-gradient-to-r from-[#0038d8] to-[#0077e6] p-6 text-white">
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    slot.active
                      ? "bg-success-container text-on-success-container"
                      : "bg-white/20 text-white"
                  }`}
                >
                  {slot.slotLabel}
                </span>
                <h2 className="mt-3 font-display text-xl font-bold">{slot.title}</h2>
                <p className="mt-1 text-xs text-white/85">
                  Audience: {slot.audience} · Target: {slot.targetCategory}
                </p>
              </div>

              <div className="p-5 flex flex-col gap-4">
                {editingSlotId === slot.id ? (
                  <div className="flex flex-col gap-3">
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      placeholder="Banner Headline"
                      className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={draftAudience}
                      onChange={(e) => setDraftAudience(e.target.value)}
                      placeholder="Target Audience"
                      className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingSlotId(null)}
                        className="rounded-lg border border-outline-variant px-3 py-1.5 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveSlot(slot.id)}
                        className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between pt-2 border-t border-outline-variant">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSlotId(slot.id);
                        setDraftTitle(slot.title);
                        setDraftAudience(slot.audience);
                      }}
                      className="rounded-lg border border-outline-variant bg-surface px-3 py-1.5 text-xs font-semibold text-on-surface hover:border-primary"
                    >
                      Edit Destination
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleLive(slot.id)}
                      className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-on-primary hover:bg-secondary"
                    >
                      {slot.active ? "Pause Slot" : "Publish Live"}
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </section>
      </div>
    </AdminShell>
  );
}
