"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { AdminShell } from "./AdminShell";

interface AdminMePayload {
  user?: {
    id: string;
    fullName: string;
    email: string;
    roles: string[];
  };
}

export function AdminProfileView() {
  const router = useRouter();
  const [fullName, setFullName] = useState("Vikram Rao");
  const [email, setEmail] = useState("admin@vrcellpoint.com");
  const [roleLabel, setRoleLabel] = useState("Super Admin");
  const [phone, setPhone] = useState("+91 98450 11223");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/auth/me")
      .then((res) => res.json() as Promise<AdminMePayload>)
      .then((json) => {
        if (!cancelled && json.user) {
          setFullName(json.user.fullName);
          setEmail(json.user.email);
          setRoleLabel(json.user.roles[0] ?? "Super Admin");
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    setSavedMsg("Profile preferences saved for this console session.");
  };

  const handleSignOutAll = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/login");
  };

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Admin Profile &amp; Security
            </h1>
            <p className="text-sm text-on-surface-variant">
              Manage your account credentials, 2FA authenticator, and active console sessions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOutAll()}
            className="rounded-lg border border-outline-variant bg-surface px-4 py-2 text-xs font-semibold text-error hover:bg-error-container"
          >
            Sign Out All Devices
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-start">
          <section className="rounded-xl border border-outline-variant bg-surface p-6 shadow-sm flex flex-col gap-5">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary font-display text-lg font-bold text-on-primary">
                {fullName.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-display text-lg font-bold text-on-surface">
                  {fullName}
                </h2>
                <p className="truncate text-xs text-on-surface-variant">{email}</p>
                <span className="mt-1 inline-block rounded-full bg-primary-container px-2.5 py-0.5 text-[11px] font-semibold text-on-primary-container">
                  {roleLabel}
                </span>
              </div>
            </div>
            <div className="border-t border-outline-variant pt-4 flex flex-col gap-2 text-xs">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Primary Hub</span>
                <span className="font-semibold text-on-surface">Bengaluru Central</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Session Status</span>
                <span className="font-semibold text-success">Verified Cookie</span>
              </div>
            </div>
          </section>

          <section className="lg:col-span-2 flex flex-col gap-6">
            <form
              onSubmit={handleSave}
              className="rounded-xl border border-outline-variant bg-surface p-6 shadow-sm flex flex-col gap-4"
            >
              <h2 className="font-display text-base font-bold text-on-surface">
                Account Details
              </h2>
              {savedMsg ? (
                <div className="rounded-lg bg-success-container px-4 py-2.5 text-xs font-semibold text-on-success-container">
                  {savedMsg}
                </div>
              ) : null}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                  Full Name
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                  Work Phone
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface sm:col-span-2">
                  Work Email
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                  />
                </label>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="rounded-lg bg-primary px-5 py-2 text-xs font-semibold text-on-primary hover:bg-secondary"
                >
                  Save Profile Changes
                </button>
              </div>
            </form>

            <section className="rounded-xl border border-outline-variant bg-surface p-6 shadow-sm flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-on-surface">
                    Two-Factor Authentication (2FA)
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    Required for approving B2B credit limits and GST payout changes.
                  </p>
                </div>
                <span className="rounded-full bg-success-container px-3 py-1 text-xs font-semibold text-on-success-container">
                  Authenticator Active
                </span>
              </div>
            </section>
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
