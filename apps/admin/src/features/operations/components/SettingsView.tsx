"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import {
  AppSettingsConfig,
  DEFAULT_APP_SETTINGS,
} from "@/shared/config/settings";

export function SettingsView() {
  const [form, setForm] = useState<AppSettingsConfig>(DEFAULT_APP_SETTINGS);
  const [newWarehouse, setNewWarehouse] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/settings")
      .then((res) => res.json() as Promise<{ settings?: AppSettingsConfig }>)
      .then((json) => {
        if (!cancelled && json.settings) {
          setForm(json.settings);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFeedback({ type: "err", text: "Unable to load settings." });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Failed to save settings." });
        return;
      }
      setFeedback({ type: "ok", text: "Application settings saved." });
    } catch {
      setFeedback({ type: "err", text: "Network error saving settings." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Application Settings
            </h1>
            <p className="text-sm text-on-surface-variant">
              Configure store profile, GST tax defaults, shipping thresholds, and security policies.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/settings/roles"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-xs font-semibold text-on-surface hover:border-primary"
            >
              Roles &amp; Permissions
            </Link>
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

        <form
          onSubmit={(e) => void handleSave(e)}
          className="rounded-xl border border-outline-variant bg-surface p-6 shadow-sm flex flex-col gap-5"
        >
          {loading ? (
            <p className="text-sm text-on-surface-variant">Loading settings...</p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                  Store Name
                  <input
                    type="text"
                    required
                    value={form.storeName}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, storeName: e.target.value }))
                    }
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                  Support Email
                  <input
                    type="email"
                    required
                    value={form.supportEmail}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        supportEmail: e.target.value,
                      }))
                    }
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                  Support Phone (10-digit)
                  <input
                    type="text"
                    required
                    maxLength={10}
                    value={form.supportPhone}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        supportPhone: e.target.value,
                      }))
                    }
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                  Free Shipping Threshold (₹)
                  <input
                    type="number"
                    min={0}
                    value={form.freeShippingThreshold}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        freeShippingThreshold: Number(e.target.value),
                      }))
                    }
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                  Flat Shipping Charge (₹)
                  <input
                    type="number"
                    min={0}
                    value={form.flatShippingCharge}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        flatShippingCharge: Number(e.target.value),
                      }))
                    }
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <label className="flex items-center gap-2.5 text-sm font-medium text-on-surface">
                <input
                  type="checkbox"
                  checked={form.requireOtpOnRegister}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      requireOtpOnRegister: e.target.checked,
                    }))
                  }
                  className="rounded border-outline-variant text-primary"
                />
                Require OTP verification during customer registration
              </label>

              <div className="border-t border-outline-variant pt-4">
                <h2 className="text-sm font-bold text-on-surface">
                  Warehouses
                </h2>
                <p className="mt-0.5 text-xs text-on-surface-variant">
                  Warehouses configured here appear in the Select Warehouse dropdown when adding products.
                </p>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={newWarehouse}
                    onChange={(e) => setNewWarehouse(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const trimmed = newWarehouse.trim();
                        if (!trimmed) return;
                        setForm((prev) => ({
                          ...prev,
                          warehouses: prev.warehouses.includes(trimmed)
                            ? prev.warehouses
                            : [...prev.warehouses, trimmed],
                        }));
                        setNewWarehouse("");
                      }
                    }}
                    placeholder="e.g. Main Warehouse - Hyderabad"
                    className="flex-1 rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = newWarehouse.trim();
                      if (!trimmed) return;
                      setForm((prev) => ({
                        ...prev,
                        warehouses: prev.warehouses.includes(trimmed)
                          ? prev.warehouses
                          : [...prev.warehouses, trimmed],
                      }));
                      setNewWarehouse("");
                    }}
                    className="rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary hover:bg-secondary"
                  >
                    + Add Warehouse
                  </button>
                </div>
                {(form.warehouses ?? []).length > 0 ? (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {(form.warehouses ?? []).map((w) => (
                      <span
                        key={w}
                        className="inline-flex items-center gap-2 rounded-md border border-outline-variant bg-surface-container-low px-2.5 py-1 text-xs font-medium text-on-surface"
                      >
                        {w}
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              warehouses: (prev.warehouses ?? []).filter((x) => x !== w),
                            }))
                          }
                          className="text-error hover:underline"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-on-surface-variant">
                    No warehouses added yet.
                  </p>
                )}
              </div>

              <div className="border-t border-outline-variant pt-4">
                <h2 className="text-sm font-bold text-on-surface">
                  Return &amp; Refund Policy
                </h2>
                <p className="mt-0.5 text-xs text-on-surface-variant">
                  Changes saved here automatically reflect in the Mobile App&apos;s Return &amp; Refund Policy.
                </p>
                <div className="mt-3">
                  <textarea
                    rows={4}
                    required
                    value={form.returnPolicyTerms ?? ""}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        returnPolicyTerms: e.target.value,
                      }))
                    }
                    placeholder="Describe return eligibility, inspection, and refund timeline..."
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-primary px-5 py-2.5 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Settings"}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </AdminShell>
  );
}
