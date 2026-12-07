"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AdminShell } from "./AdminShell";

interface CourierPartner {
  id: string;
  name: string;
  description: string;
  avgTransit: string;
  rateLabel: string;
  rateValue: string;
  active: boolean;
}

interface ShippingConfig {
  couriers: CourierPartner[];
  rules: {
    cutoffTime: string;
    b2cFreeShippingAbove: string;
    b2bFreeFreightAbove: string;
  };
}

export function ShippingView() {
  const [config, setConfig] = useState<ShippingConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [showAddCourier, setShowAddCourier] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newTransit, setNewTransit] = useState("2–4 Days");
  const [newRate, setNewRate] = useState("₹65 / 500g");

  useEffect(() => {
    fetch("/api/admin/shipping")
      .then(async (res) => {
        const json = (await res.json()) as {
          config?: ShippingConfig;
          error?: string;
        };
        if (!res.ok) {
          setFeedback({
            type: "err",
            text: json.error ?? "Unable to load shipping configuration.",
          });
          return;
        }
        if (json.config) setConfig(json.config);
      })
      .catch(() => {
        setFeedback({
          type: "err",
          text: "Network error loading shipping configuration.",
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredCouriers = useMemo(() => {
    if (!config) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return config.couriers;
    return config.couriers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    );
  }, [config, searchQuery]);

  const persistConfig = async (nextConfig: ShippingConfig, okMsg: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/shipping", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextConfig),
      });
      const json = (await res.json()) as {
        config?: ShippingConfig;
        error?: string;
      };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error ?? "Failed to save shipping configuration.",
        });
        return;
      }
      if (json.config) setConfig(json.config);
      setFeedback({ type: "ok", text: okMsg });
    } catch {
      setFeedback({ type: "err", text: "Network error saving shipping rules." });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCourier = async (id: string) => {
    if (!config) return;
    const nextConfig: ShippingConfig = {
      ...config,
      couriers: config.couriers.map((c) =>
        c.id === id ? { ...c, active: !c.active } : c
      ),
    };
    await persistConfig(nextConfig, "Courier partner status updated.");
  };

  const handleAddCourier = async (e: FormEvent) => {
    e.preventDefault();
    if (!config || !newName.trim() || !newDesc.trim()) return;
    const created: CourierPartner = {
      id: newName.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now(),
      name: newName.trim(),
      description: newDesc.trim(),
      avgTransit: newTransit.trim(),
      rateLabel: "Base Rate",
      rateValue: newRate.trim(),
      active: true,
    };
    const nextConfig: ShippingConfig = {
      ...config,
      couriers: [...config.couriers, created],
    };
    await persistConfig(nextConfig, `Added courier partner ${created.name}.`);
    setShowAddCourier(false);
    setNewName("");
    setNewDesc("");
  };

  const handleSaveRules = async (e: FormEvent) => {
    e.preventDefault();
    if (!config) return;
    await persistConfig(config, "Shipping & free-freight rules saved.");
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Shipping &amp; Courier Partners
            </h1>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Manage courier SLAs, B2B bulk freight rates, and same-day dispatch
              cutoffs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courier, pincode, or zone..."
              className="w-64 rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
            />
            <button
              type="button"
              onClick={() => setShowAddCourier((p) => !p)}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary"
            >
              {showAddCourier ? "Close" : "+ Add Courier"}
            </button>
          </div>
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

        {showAddCourier && (
          <form
            onSubmit={handleAddCourier}
            className="grid gap-4 rounded-xl border border-outline-variant bg-surface p-5 sm:grid-cols-4"
          >
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Courier Partner Name"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
            />
            <input
              required
              value={newTransit}
              onChange={(e) => setNewTransit(e.target.value)}
              placeholder="Avg. Transit (e.g. 2–4 Days)"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
            />
            <input
              required
              value={newRate}
              onChange={(e) => setNewRate(e.target.value)}
              placeholder="Base Rate (e.g. ₹65 / 500g)"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary"
            >
              {saving ? "Saving..." : "Save Courier"}
            </button>
            <input
              required
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Coverage & handling description..."
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs sm:col-span-4"
            />
          </form>
        )}

        {loading || !config ? (
          <div className="rounded-xl border border-outline-variant bg-surface p-8 text-center text-xs text-on-surface-variant">
            Loading courier partners...
          </div>
        ) : (
          <>
            <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {filteredCouriers.map((courier) => (
                <article
                  key={courier.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-outline-variant bg-surface p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-on-surface">
                        {courier.name}
                      </h2>
                      <button
                        type="button"
                        onClick={() => handleToggleCourier(courier.id)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          courier.active
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {courier.active ? "Active" : "Paused"}
                      </button>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-on-surface-variant">
                      {courier.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-outline-variant pt-3">
                    <div>
                      <p className="text-[11px] text-on-surface-variant">
                        Avg. Transit
                      </p>
                      <p className="text-xs font-bold tabular-nums text-on-surface">
                        {courier.avgTransit}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-on-surface-variant">
                        {courier.rateLabel}
                      </p>
                      <p className="text-xs font-bold tabular-nums text-primary">
                        {courier.rateValue}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </section>

            <form
              onSubmit={handleSaveRules}
              className="space-y-4 rounded-xl border border-outline-variant bg-surface p-5"
            >
              <h2 className="text-sm font-bold text-on-surface">
                Dispatch &amp; Free Shipping Rules
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-on-surface-variant">
                    Same-Day Cutoff Time
                  </span>
                  <input
                    type="text"
                    value={config.rules.cutoffTime}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        rules: { ...config.rules, cutoffTime: e.target.value },
                      })
                    }
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-on-surface-variant">
                    B2C Free Shipping Above
                  </span>
                  <input
                    type="text"
                    value={config.rules.b2cFreeShippingAbove}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        rules: {
                          ...config.rules,
                          b2cFreeShippingAbove: e.target.value,
                        },
                      })
                    }
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-on-surface-variant">
                    B2B Free Freight Above
                  </span>
                  <input
                    type="text"
                    value={config.rules.b2bFreeFreightAbove}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        rules: {
                          ...config.rules,
                          b2bFreeFreightAbove: e.target.value,
                        },
                      })
                    }
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface"
                  />
                </label>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-primary px-5 py-2 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Shipping Rules"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </AdminShell>
  );
}
