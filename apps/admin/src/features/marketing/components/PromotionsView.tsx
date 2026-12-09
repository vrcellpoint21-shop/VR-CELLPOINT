"use client";

import { FormEvent, useEffect, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { formatINR } from "@/features/catalog/services/pricing";

interface CouponRow {
  id: string;
  code: string;
  description: string | null;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number;
  minOrderAmount: number | null;
  applicableTo: string;
  usedCount: number;
  isActive: boolean;
}

export function PromotionsView() {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FIXED">("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrderAmount, setMinOrderAmount] = useState("1000");
  const [applicableTo, setApplicableTo] = useState<"ALL" | "B2C" | "B2B">("ALL");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const loadCoupons = async () => {
    const res = await fetch("/api/admin/promotions");
    const json = (await res.json()) as { coupons?: CouponRow[] };
    setCoupons(json.coupons ?? []);
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/promotions")
      .then((res) => res.json() as Promise<{ coupons?: CouponRow[] }>)
      .then((json) => {
        if (!cancelled) setCoupons(json.coupons ?? []);
      })
      .catch(() => {
        if (!cancelled) setFeedback({ type: "err", text: "Unable to load coupons." });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/admin/promotions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: minOrderAmount ? Number(minOrderAmount) : null,
        applicableTo,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error ?? "Failed to create coupon." });
      return;
    }
    setCode("");
    setFeedback({ type: "ok", text: "Coupon created." });
    await loadCoupons();
  };

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
            Promotions &amp; Coupons
          </h1>
          <p className="text-sm text-on-surface-variant">
            Create discount codes for B2C retail, B2B wholesale, or all customers.
          </p>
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
          onSubmit={(e) => void handleCreate(e)}
          className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm flex flex-col gap-4"
        >
          <h2 className="font-display text-base font-bold text-on-surface">
            Create Coupon Code
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="CODE (e.g. SPARES10)"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-sm uppercase"
            />
            <select
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value as "PERCENTAGE" | "FIXED")
              }
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            >
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FIXED">Flat Amount (â‚¹)</option>
            </select>
            <input
              type="number"
              required
              min={1}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              placeholder="Discount value"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={0}
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              placeholder="Min order â‚¹"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            />
            <select
              value={applicableTo}
              onChange={(e) =>
                setApplicableTo(e.target.value as "ALL" | "B2C" | "B2B")
              }
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            >
              <option value="ALL">All Customers</option>
              <option value="B2C">B2C Only</option>
              <option value="B2B">Approved B2B Only</option>
            </select>
          </div>
          <button
            type="submit"
            className="self-start rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary"
          >
            + Create Coupon
          </button>
        </form>

        <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface shadow-sm">
          {loading ? (
            <div className="p-8 text-center text-sm text-on-surface-variant">
              Loading coupons...
            </div>
          ) : coupons.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-on-surface">
                No active coupons yet
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                Create a coupon above to enable checkout discounts.
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Code</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Discount</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Min Order</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Target</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Used</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-primary">
                      {c.code}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-on-surface">
                      {c.discountType === "PERCENTAGE"
                        ? `${c.discountValue}%`
                        : formatINR(c.discountValue)}
                    </td>
                    <td className="px-4 py-3 text-sm text-on-surface-variant">
                      {c.minOrderAmount ? formatINR(c.minOrderAmount) : "â€”"}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">{c.applicableTo}</td>
                    <td className="px-4 py-3 text-sm tabular-nums">{c.usedCount}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch("/api/admin/promotions", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
                          });
                          await loadCoupons();
                        }}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          c.isActive
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {c.isActive ? "Active" : "Paused"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-base font-bold text-on-surface">
                Active Mobile Home Banner Preview
              </h2>
              <p className="text-xs text-on-surface-variant">
                Live preview of the promotional banner rendered on the VRShop1 mobile home screen.
              </p>
            </div>
            <span className="rounded-full bg-primary-container px-3 py-1 text-xs font-semibold text-on-primary-container">
              {coupons.filter((c) => c.isActive).length} Active Coupons
            </span>
          </div>
          <div className="rounded-2xl bg-gradient-to-r from-[#0038d8] to-[#0077e6] p-6 text-white shadow-md">
            <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
              VRShop1 Exclusive
            </span>
            <h3 className="mt-3 font-display text-xl font-bold">
              Genuine Mobile Spare Parts â€” B2C &amp; B2B Wholesale
            </h3>
            <p className="mt-1 text-xs text-white/85">
              {coupons.length > 0
                ? `Use code ${coupons[0].code} at checkout for instant savings on OEM displays, batteries & ICs.`
                : "Create a coupon above to feature an instant discount code in the mobile banner."}
            </p>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
