"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

export default function AdminResetPasswordPage() {
  const router = useRouter();
  const [email] = useState(() =>
    typeof window !== "undefined"
      ? sessionStorage.getItem("admin-reset-email") ?? ""
      : ""
  );
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const storedEmail = sessionStorage.getItem("admin-reset-email");
    const confirmed = sessionStorage.getItem("admin-reset-confirmed");
    if (!storedEmail || !confirmed) {
      router.replace("/forgot-password");
    }
  }, [router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const confirmedToken = sessionStorage.getItem("admin-reset-confirmed");
      const res = await fetch("/api/admin/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset",
          email,
          confirmedToken,
          newPassword: password,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        setError(json?.error ?? "Unable to update the password.");
        return;
      }

      sessionStorage.removeItem("admin-reset-token");
      sessionStorage.removeItem("admin-reset-confirmed");
      sessionStorage.removeItem("admin-reset-email");
      setDone(true);
    } catch {
      setError("Unable to reach the server.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-outline-variant bg-surface p-8 shadow-sm">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-16 h-16 rounded-2xl border border-outline-variant bg-surface-container-low flex items-center justify-center mb-3">
            <Image
              src="/vr-logo.png"
              alt="VRCELL POINT"
              width={48}
              height={48}
              unoptimized
              className="object-contain"
            />
          </div>
          <h1 className="font-display text-2xl font-bold text-on-surface">
            Set New Password
          </h1>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mt-0.5">
            Step 3 of 3 — New Credentials
          </p>
        </div>

        {done ? (
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="w-14 h-14 rounded-full bg-success-container flex items-center justify-center text-2xl text-on-success-container">
              ✓
            </div>
            <p className="text-sm font-semibold text-on-surface">
              Password updated successfully.
            </p>
            <Link
              href="/login"
              className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-on-primary hover:bg-secondary"
            >
              Sign In with New Password
            </Link>
          </div>
        ) : (
          <>
            {error ? (
              <div
                role="alert"
                className="mb-4 rounded-lg bg-error-container px-4 py-3 text-sm font-medium text-on-error-container"
              >
                {error}
              </div>
            ) : null}

            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="flex flex-col gap-4"
            >
              <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface">
                New Password
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface">
                Confirm New Password
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter the new password"
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 rounded-lg bg-primary py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
              >
                {submitting ? "Updating..." : "Update Password"}
              </button>
            </form>

            <div className="mt-6 text-center">
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-primary hover:underline"
              >
                ← Start over
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
