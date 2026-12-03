"use client";

import { FormEvent, useEffect, useState } from "react";
import { AdminShell } from "./AdminShell";

interface MobileModelItem {
  id: string;
  name: string;
  modelCode: string | null;
}

interface MobileBrandGroup {
  id: string;
  name: string;
  slug: string;
  models: MobileModelItem[];
}

export function MobileModelsView() {
  const [brands, setBrands] = useState<MobileBrandGroup[]>([]);
  const [brandName, setBrandName] = useState("");
  const [selectedBrandId, setSelectedBrandId] = useState("");
  const [modelName, setModelName] = useState("");
  const [modelCode, setModelCode] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [loading, setLoading] = useState(true);

  const refreshModels = async () => {
    const res = await fetch("/api/admin/models");
    const json = (await res.json()) as { mobileBrands?: MobileBrandGroup[] };
    const list = json.mobileBrands ?? [];
    setBrands(list);
    if (list.length > 0 && !selectedBrandId) {
      setSelectedBrandId(list[0].id);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/models")
      .then((res) => res.json() as Promise<{ mobileBrands?: MobileBrandGroup[] }>)
      .then((json) => {
        if (!cancelled) {
          const list = json.mobileBrands ?? [];
          setBrands(list);
          if (list.length > 0) setSelectedBrandId(list[0].id);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFeedback({ type: "err", text: "Unable to load mobile brands." });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAddBrand = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/admin/models", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "brand", name: brandName }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error ?? "Failed to add mobile brand." });
      return;
    }
    setBrandName("");
    setFeedback({ type: "ok", text: "Mobile brand added." });
    await refreshModels();
  };

  const handleAddModel = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/admin/models", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "model",
        mobileBrandId: selectedBrandId,
        name: modelName,
        modelCode: modelCode || null,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error ?? "Failed to add mobile model." });
      return;
    }
    setModelName("");
    setModelCode("");
    setFeedback({ type: "ok", text: "Mobile model added." });
    await refreshModels();
  };

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
            Mobile Brands &amp; Models
          </h1>
          <p className="text-sm text-on-surface-variant">
            Maintain compatible smartphone brands and device models for spare part mapping.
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

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form
            onSubmit={(e) => void handleAddBrand(e)}
            className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface p-5 shadow-sm"
          >
            <h2 className="font-display text-base font-bold text-on-surface">
              Add Mobile Phone Brand
            </h2>
            <input
              type="text"
              required
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="e.g. Apple, Samsung, OnePlus"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
            />
            <button
              type="submit"
              className="self-start rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary"
            >
              + Add Mobile Brand
            </button>
          </form>

          <form
            onSubmit={(e) => void handleAddModel(e)}
            className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface p-5 shadow-sm"
          >
            <h2 className="font-display text-base font-bold text-on-surface">
              Add Device Model
            </h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                required
                value={selectedBrandId}
                onChange={(e) => setSelectedBrandId(e.target.value)}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
              >
                <option value="">Select Brand</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                placeholder="Model (e.g. iPhone 14 Pro)"
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
              />
              <input
                type="text"
                value={modelCode}
                onChange={(e) => setModelCode(e.target.value)}
                placeholder="Code (e.g. A2890)"
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
              />
            </div>
            <button
              type="submit"
              className="self-start rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary"
            >
              + Add Device Model
            </button>
          </form>
        </div>

        <section className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
          <h2 className="mb-4 font-display text-lg font-bold text-on-surface">
            Compatibility Directory
          </h2>
          {loading ? (
            <p className="text-xs text-on-surface-variant">Loading mobile directory...</p>
          ) : brands.length === 0 ? (
            <p className="text-xs text-on-surface-variant">
              No mobile brands or models added yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {brands.map((brand) => (
                <div
                  key={brand.id}
                  className="rounded-lg border border-outline-variant bg-surface-container-low p-4"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-on-surface">
                      {brand.name}
                    </h3>
                    <span className="text-[11px] font-semibold text-primary">
                      {brand.models.length} models
                    </span>
                  </div>
                  {brand.models.length === 0 ? (
                    <p className="text-xs text-on-surface-variant">No models yet</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {brand.models.map((m) => (
                        <span
                          key={m.id}
                          className="rounded-md border border-outline-variant bg-surface px-2 py-1 text-xs text-on-surface"
                        >
                          {m.name}
                          {m.modelCode ? ` (${m.modelCode})` : ""}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
