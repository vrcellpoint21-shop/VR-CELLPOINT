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
            <Link
              href="/audit-logs"
              className="rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-xs font-semibold text-on-surface hover:border-primary"
            >
              Audit Logs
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
                  Default GST (%)
                  <input
                    type="number"
                    min={0}
                    max={28}
                    value={form.defaultGstPercent}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        defaultGstPercent: Number(e.target.value),
                      }))
                    }
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                  Free Shipping Threshold (â‚¹)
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
                  Flat Shipping Charge (â‚¹)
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
                  Payment Gateway, Email &amp; SMS Providers
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
                  <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                    Cashfree Environment
                    <select
                      value={form.cashfreeEnv ?? "SANDBOX"}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          cashfreeEnv: e.target.value as "SANDBOX" | "PRODUCTION",
                        }))
                      }
                      className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                    >
                      <option value="SANDBOX">Sandbox (Test)</option>
                      <option value="PRODUCTION">Production (Live)</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                    SMTP Host (Email)
                    <input
                      type="text"
                      value={form.smtpHost ?? ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          smtpHost: e.target.value,
                        }))
                      }
                      placeholder="smtp.sendgrid.net"
                      className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                    SMS / OTP Provider
                    <input
                      type="text"
                      value={form.smsProvider ?? "MSG91 / Mock OTP"}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          smsProvider: e.target.value,
                        }))
                      }
                      className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                    />
                  </label>
                </div>
              </div>

              <div className="border-t border-outline-variant pt-4">
                <h2 className="text-sm font-bold text-on-surface">
                  Policy &amp; Warranty Management
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
                  <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                    Return Window (Days)
                    <input
                      type="number"
                      min={0}
                      max={90}
                      value={form.returnWindowDays ?? 7}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          returnWindowDays: Number(e.target.value),
                        }))
                      }
                      className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface md:col-span-2">
                    Default Warranty Policy
                    <input
                      type="text"
                      value={form.warrantyTerms ?? ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          warrantyTerms: e.target.value,
                        }))
                      }
                      className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                    />
                  </label>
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
