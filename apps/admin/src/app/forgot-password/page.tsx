"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function AdminForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<
    { type: "ok" | "err" | "otp"; text: string } | null
  >(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request", email }),
      });
      const json = (await res.json().catch(() => null)) as {
        error?: string;
        resetToken?: string;
        devOtp?: string;
        message?: string;
      } | null;

      if (!res.ok || !json?.resetToken) {
        setFeedback({
          type: "err",
          text: json?.error ?? "Unable to request a reset OTP.",
        });
        return;
      }

      // Persist the reset token for the OTP step
      sessionStorage.setItem("admin-reset-email", email);
      sessionStorage.setItem("admin-reset-token", json.resetToken);
      if (json.devOtp) {
        sessionStorage.setItem("admin-reset-dev-otp", json.devOtp);
      } else {
        sessionStorage.removeItem("admin-reset-dev-otp");
      }

      setFeedback({
        type: "ok",
        text:
          (json.message ?? "Reset OTP sent.") +
          (json.devOtp ? ` (Dev OTP: ${json.devOtp})` : ""),
      });

      setTimeout(() => {
        router.push("/verify-otp");
      }, 900);
    } catch {
      setFeedback({ type: "err", text: "Unable to reach the server." });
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
              alt="VR Mall"
              width={48}
              height={48}
              unoptimized
              className="object-contain"
            />
          </div>
          <h1 className="font-display text-2xl font-bold text-on-surface">
            Reset Admin Password
          </h1>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mt-0.5">
            Step 1 of 3 — Verify Account
          </p>
        </div>

        {feedback ? (
          <div
            role="alert"
            className={`mb-4 rounded-lg px-4 py-3 text-sm font-medium ${
              feedback.type === "err"
                ? "bg-error-container text-on-error-container"
                : "bg-success-container text-on-success-container"
            }`}
          >
            {feedback.text}
          </div>
        ) : null}

        <p className="mb-4 text-xs text-on-surface-variant">
          Enter the email registered to your admin account. We&apos;ll send a
          6-digit OTP to proceed with the password reset.
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface">
            Admin Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@VR Mall.com"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 rounded-lg bg-primary py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
          >
            {submitting ? "Sending OTP..." : "Send Reset OTP"}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-xs">
          <Link href="/login" className="font-semibold text-primary hover:underline">
            ← Back to Sign In
          </Link>
          <span className="text-on-surface-variant">
            OTP expires in 10 minutes
          </span>
        </div>
      </div>
    </div>
  );
}
