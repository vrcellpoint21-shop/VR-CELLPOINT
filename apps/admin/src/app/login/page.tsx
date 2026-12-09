"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const payload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        setError(payload?.error ?? "Invalid admin credentials.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Unable to reach authentication server.");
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
              alt="VRShop1"
              width={48}
              height={48}
              unoptimized
              className="object-contain"
            />
          </div>
          <h1 className="font-display text-2xl font-bold text-on-surface">
            VRShop1
          </h1>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mt-0.5">
            Admin Console Sign In
          </p>
        </div>

        {error ? (
          <div
            role="alert"
            className="mb-4 rounded-lg bg-error-container px-4 py-3 text-sm font-medium text-on-error-container"
          >
            {error}
          </div>
        ) : null}

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface">
            Admin Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@VRShop1.com"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface">
            Password
            <div className="relative flex items-center">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3.5 py-2.5 pr-16 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 text-xs font-semibold text-primary"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 rounded-lg bg-primary py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign In to Console"}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-xs">
          <a
            href="/forgot-password"
            className="font-semibold text-primary hover:underline"
          >
            Forgot password?
          </a>
          <a
            href="/employee/login"
            className="font-semibold text-on-surface-variant hover:text-primary hover:underline"
          >
            Employee Panel Login →
          </a>
        </div>
      </div>
    </div>
  );
}
