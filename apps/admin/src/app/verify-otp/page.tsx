"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

export default function AdminVerifyOtpPage() {
  const router = useRouter();
  const [email] = useState(() =>
    typeof window !== "undefined"
      ? sessionStorage.getItem("admin-reset-email") ?? ""
      : ""
  );
  const [otp, setOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(() =>
    typeof window !== "undefined"
      ? sessionStorage.getItem("admin-reset-dev-otp")
      : null
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const storedEmail = sessionStorage.getItem("admin-reset-email");
    const storedToken = sessionStorage.getItem("admin-reset-token");
    if (!storedEmail || !storedToken) {
      router.replace("/forgot-password");
    }
  }, [router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const resetToken = sessionStorage.getItem("admin-reset-token");
      const res = await fetch("/api/admin/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", email, otp, resetToken }),
      });
      const json = (await res.json().catch(() => null)) as {
        error?: string;
        confirmedToken?: string;
      } | null;

      if (!res.ok || !json?.confirmedToken) {
        setError(json?.error ?? "Invalid OTP. Please try again.");
        return;
      }

      sessionStorage.setItem("admin-reset-confirmed", json.confirmedToken);
      router.push("/reset-password");
    } catch {
      setError("Unable to reach the server.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setResending(true);
    try {
      const res = await fetch("/api/admin/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request", email }),
      });
      const json = (await res.json().catch(() => null)) as {
        resetToken?: string;
        devOtp?: string;
        error?: string;
      } | null;

      if (!res.ok || !json?.resetToken) {
        setError(json?.error ?? "Unable to resend the OTP.");
        return;
      }
      sessionStorage.setItem("admin-reset-token", json.resetToken);
      if (json.devOtp) {
        sessionStorage.setItem("admin-reset-dev-otp", json.devOtp);
        setDevOtpHint(json.devOtp);
      }
      setOtp("");
    } catch {
      setError("Unable to reach the server.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-outline-variant bg-surface p-8 shadow-sm">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-16 h-16 rounded-2xl border border-outline-variant bg-surface-container-low flex items-center justify-center mb-3">
            <Image
              src="/vr-logo.png"
              alt="VR Mall"
              width={48}
              height={48}
              unoptimized
              className="object-contain"
            />
          </div>
          <h1 className="font-display text-2xl font-bold text-on-surface">
            Verify OTP
          </h1>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mt-0.5">
            Step 2 of 3 — OTP Verification
          </p>
        </div>

        {devOtpHint ? (
          <div className="mb-4 rounded-lg border border-primary/30 bg-primary-container/40 px-4 py-2.5 text-center text-xs font-bold text-primary">
            Dev OTP: {devOtpHint}
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="mb-4 rounded-lg bg-error-container px-4 py-3 text-sm font-medium text-on-error-container"
          >
            {error}
          </div>
        ) : null}

        <p className="mb-4 text-xs text-on-surface-variant">
          Enter the 6-digit OTP sent for{" "}
          <span className="font-semibold text-on-surface">{email}</span>.
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface">
            6-Digit OTP
            <input
              type="text"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder="••••••"
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3.5 py-3 text-center text-2xl font-mono tracking-[0.5em] text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </label>

          <button
            type="submit"
            disabled={submitting || otp.length !== 6}
            className="mt-2 rounded-lg bg-primary py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
          >
            {submitting ? "Verifying..." : "Verify OTP"}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-xs">
          <Link
            href="/forgot-password"
            className="font-semibold text-primary hover:underline"
          >
            ← Change email
          </Link>
          <button
            type="button"
            onClick={() => void handleResend()}
            disabled={resending}
            className="font-semibold text-primary hover:underline disabled:opacity-60"
          >
            {resending ? "Resending..." : "Resend OTP"}
          </button>
        </div>
      </div>
    </div>
  );
}
