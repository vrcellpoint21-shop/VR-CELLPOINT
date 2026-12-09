"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, KeyRound, Lock } from "lucide-react";

export default function EmployeeLoginPage() {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/employee/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId: employeeId.trim(), password }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Invalid Employee ID or password.");
        return;
      }
      router.push("/employee");
      router.refresh();
    } catch {
      setError("Network error signing in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-container-low p-4">
      <div className="w-full max-w-md rounded-2xl border border-outline-variant bg-surface p-7 shadow-sm space-y-6">
        <div className="space-y-1 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-on-primary">
            <BadgeCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-on-surface">
            VRShop1 Employee Panel
          </h1>
          <p className="text-xs text-on-surface-variant">
            Sign in with the Employee ID and password assigned by Admin
          </p>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="employee-id"
              className="mb-1.5 block text-xs font-semibold text-on-surface"
            >
              Employee ID
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-on-surface-variant" />
              <input
                id="employee-id"
                required
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value.toUpperCase())}
                placeholder="EMP-1001"
                className="w-full rounded-xl border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-mono text-sm text-on-surface outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="employee-password"
              className="mb-1.5 block text-xs font-semibold text-on-surface"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-on-surface-variant" />
              <input
                id="employee-password"
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 text-sm text-on-surface outline-none focus:border-primary"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-primary py-2.5 text-sm font-bold text-on-primary transition hover:opacity-95 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In to Employee Panel"}
          </button>
        </form>

        <div className="border-t border-outline-variant pt-4 text-center">
          <Link
            href="/login"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Admin Console Login →
          </Link>
        </div>
      </div>
    </div>
  );
}
