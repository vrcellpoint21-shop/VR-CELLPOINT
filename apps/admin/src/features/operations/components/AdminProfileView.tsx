"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";

interface AdminMePayload {
  admin?: {
    id: string;
    fullName: string;
    email: string;
    mobileNumber: string;
    roleName: string;
    roleSlug: string;
    lastLoginAt: string | null;
    createdAt: string;
  };
  error?: string;
}

export function AdminProfileView() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [roleLabel, setRoleLabel] = useState("Super Admin");
  const [lastLoginAt, setLastLoginAt] = useState<string | null>(null);
  const [createdAt, setCreatedAt] = useState<string | null>(null);

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/auth/me")
      .then((res) => res.json() as Promise<AdminMePayload>)
      .then((json) => {
        if (cancelled) return;
        if (json.admin) {
          setFullName(json.admin.fullName);
          setEmail(json.admin.email);
          setPhone(json.admin.mobileNumber ?? "");
          setRoleLabel(json.admin.roleName || "Super Admin");
          setLastLoginAt(json.admin.lastLoginAt);
          setCreatedAt(json.admin.createdAt);
        } else if (json.error) {
          setFeedback({ type: "err", text: json.error });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFeedback({ type: "err", text: "Unable to load admin profile." });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingProfile(true);
    try {
      const res = await fetch("/api/admin/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_profile",
          fullName: fullName.trim(),
          email: email.trim(),
          mobileNumber: phone.trim(),
        }),
      });
      const json = (await res.json()) as AdminMePayload & { message?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Failed to update profile." });
        return;
      }
      if (json.admin) {
        setFullName(json.admin.fullName);
        setEmail(json.admin.email);
        setPhone(json.admin.mobileNumber ?? "");
      }
      window.dispatchEvent(new Event("vrmall-admin-profile-updated"));
      setFeedback({
        type: "ok",
        text: json.message ?? "Profile updated successfully.",
      });
    } catch {
      setFeedback({ type: "err", text: "Network error updating profile." });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: "err",
        text: "New password and confirmation do not match.",
      });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordFeedback({
        type: "err",
        text: "New password must be at least 6 characters.",
      });
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch("/api/admin/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "change_password",
          currentPassword,
          newPassword,
        }),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setPasswordFeedback({
          type: "err",
          text: json.error ?? "Unable to update password.",
        });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordFeedback({
        type: "ok",
        text: json.message ?? "Password updated successfully.",
      });
    } catch {
      setPasswordFeedback({
        type: "err",
        text: "Network error changing password.",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSignOutAll = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const initials = (fullName.trim() || "AD")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/"
              className="mb-1.5 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              ← Back to Dashboard
            </Link>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Admin Profile &amp; Security
            </h1>
            <p className="text-sm text-on-surface-variant">
              Manage your VR Mall account details, password, and 2FA security.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOutAll()}
            className="rounded-lg border border-outline-variant bg-surface px-4 py-2 text-xs font-semibold text-error hover:bg-error-container"
          >
            Sign Out
          </button>
        </div>

        {loading ? (
          <div className="rounded-xl border border-outline-variant bg-surface p-8 text-center text-sm text-on-surface-variant">
            Loading admin profile from database...
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-start">
            <section className="rounded-xl border border-outline-variant bg-surface p-6 shadow-sm flex flex-col gap-5">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary font-display text-lg font-bold text-on-primary">
                  {initials}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate font-display text-lg font-bold text-on-surface">
                    {fullName || "Admin"}
                  </h2>
                  <p className="truncate text-xs text-on-surface-variant">{email}</p>
                  <span className="mt-1 inline-block rounded-full bg-primary-container px-2.5 py-0.5 text-[11px] font-semibold text-on-primary-container">
                    {roleLabel}
                  </span>
                </div>
              </div>
              <div className="border-t border-outline-variant pt-4 flex flex-col gap-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Phone</span>
                  <span className="font-semibold text-on-surface">
                    {phone || "Not set"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Last Login</span>
                  <span className="font-semibold text-on-surface">
                    {lastLoginAt
                      ? new Date(lastLoginAt).toLocaleString("en-IN")
                      : "Active"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Member Since</span>
                  <span className="font-semibold text-on-surface">
                    {createdAt
                      ? new Date(createdAt).toLocaleDateString("en-IN")
                      : "—"}
                  </span>
                </div>
              </div>
            </section>

            <section className="lg:col-span-2 flex flex-col gap-6">
              <form
                onSubmit={handleSaveProfile}
                className="rounded-xl border border-outline-variant bg-surface p-6 shadow-sm flex flex-col gap-4"
              >
                <h2 className="font-display text-base font-bold text-on-surface">
                  Account Details
                </h2>
                {feedback ? (
                  <div
                    className={`rounded-lg px-4 py-2.5 text-xs font-semibold ${
                      feedback.type === "ok"
                        ? "bg-success-container text-on-success-container"
                        : "bg-error-container text-on-error-container"
                    }`}
                  >
                    {feedback.text}
                  </div>
                ) : null}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                    Full Name *
                    <input
                      required
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                    Phone Number
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface sm:col-span-2">
                    Work Email *
                    <input
                      required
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
                    disabled={savingProfile}
                    className="rounded-lg bg-primary px-5 py-2 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-60"
                  >
                    {savingProfile ? "Saving..." : "Save Profile Changes"}
                  </button>
                </div>
              </form>

              <form
                onSubmit={handleChangePassword}
                className="rounded-xl border border-outline-variant bg-surface p-6 shadow-sm flex flex-col gap-4"
              >
                <h2 className="font-display text-base font-bold text-on-surface">
                  Change Password
                </h2>
                {passwordFeedback ? (
                  <div
                    className={`rounded-lg px-4 py-2.5 text-xs font-semibold ${
                      passwordFeedback.type === "ok"
                        ? "bg-success-container text-on-success-container"
                        : "bg-error-container text-on-error-container"
                    }`}
                  >
                    {passwordFeedback.text}
                  </div>
                ) : null}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                    Current Password *
                    <input
                      required
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                    New Password *
                    <input
                      required
                      type="password"
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                    Confirm New Password *
                    <input
                      required
                      type="password"
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                    />
                  </label>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="rounded-lg bg-primary px-5 py-2 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-60"
                  >
                    {savingPassword ? "Updating..." : "Update Password"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
