"use client";

import { FormEvent, useEffect, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { ImagePickerField } from "../../../shared/components/media/ImagePickerField";

interface MobileModelItem {
  id: string;
  name: string;
  modelCode: string | null;
  isActive: boolean;
}

interface MobileBrandGroup {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  isActive: boolean;
  models: MobileModelItem[];
}

export function MobileModelsView() {
  const [brands, setBrands] = useState<MobileBrandGroup[]>([]);
  const [brandName, setBrandName] = useState("");
  const [brandLogoUrl, setBrandLogoUrl] = useState("");
  const [selectedBrandId, setSelectedBrandId] = useState("");
  const [modelName, setModelName] = useState("");
  const [modelCode, setModelCode] = useState("");
  const [editingBrandId, setEditingBrandId] = useState<string | null>(null);
  const [editingBrandName, setEditingBrandName] = useState("");
  const [editingBrandLogo, setEditingBrandLogo] = useState("");
  const [editingBrandActive, setEditingBrandActive] = useState(true);
  const [editingModelId, setEditingModelId] = useState<string | null>(null);
  const [editingModelName, setEditingModelName] = useState("");
  const [editingModelCode, setEditingModelCode] = useState("");
  const [editingModelActive, setEditingModelActive] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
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
      body: JSON.stringify({
        kind: "brand",
        name: brandName,
        logoUrl: brandLogoUrl.trim() || null,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback({
        type: "err",
        text: json.error ?? "Failed to add mobile brand.",
      });
      return;
    }
    setBrandName("");
    setBrandLogoUrl("");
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
      setFeedback({
        type: "err",
        text: json.error ?? "Failed to add mobile model.",
      });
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
            Full CRUD management for smartphone brands, brand logos, and compatible device models.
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
            <ImagePickerField
              compact
              value={brandLogoUrl}
              onChange={setBrandLogoUrl}
              searchQuery={brandName ? `${brandName} logo` : "mobile brand logo"}
              placeholder="Brand logo URL, drag & drop, or upload"
              maxKb={512}
              onError={(msg) => setFeedback({ type: "err", text: msg })}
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
            <p className="text-xs text-on-surface-variant">
              Loading mobile directory...
            </p>
          ) : brands.length === 0 ? (
            <p className="text-xs text-on-surface-variant">
              No mobile brands or models added yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {brands.map((brand) => (
                <div
                  key={brand.id}
                  className="flex flex-col gap-3 rounded-lg border border-outline-variant bg-surface-container-low p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {brand.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={brand.logoUrl}
                          alt={brand.name}
                          className="h-7 w-7 rounded-md border border-outline-variant bg-surface object-contain p-0.5"
                        />
                      ) : null}
                      <div>
                        <h3 className="font-display text-sm font-bold text-on-surface">
                          {brand.name}
                        </h3>
                        <span className="text-[11px] font-semibold text-primary">
                          {brand.models.length} models
                          {!brand.isActive ? " ⬢ Disabled" : ""}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBrandId(
                            editingBrandId === brand.id ? null : brand.id
                          );
                          setEditingBrandName(brand.name);
                          setEditingBrandLogo(brand.logoUrl ?? "");
                          setEditingBrandActive(brand.isActive);
                        }}
                        className="rounded border border-outline-variant bg-surface px-2 py-0.5 text-[11px] font-semibold hover:border-primary"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(
                            `/api/admin/models?kind=brand&id=${encodeURIComponent(
                              brand.id
                            )}`,
                            { method: "DELETE" }
                          );
                          if (res.ok) {
                            setFeedback({
                              type: "ok",
                              text: `Removed mobile brand ${brand.name}.`,
                            });
                            await refreshModels();
                          }
                        }}
                        className="rounded border border-error/30 bg-surface px-2 py-0.5 text-[11px] font-semibold text-error"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {editingBrandId === brand.id ? (
                    <div className="space-y-2 rounded-lg border border-outline-variant bg-surface p-2.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editingBrandName}
                          onChange={(e) => setEditingBrandName(e.target.value)}
                          className="flex-1 rounded border border-outline-variant px-2 py-1 text-xs"
                        />
                        <label className="flex items-center gap-1 text-[11px] font-semibold">
                          <input
                            type="checkbox"
                            checked={editingBrandActive}
                            onChange={(e) =>
                              setEditingBrandActive(e.target.checked)
                            }
                          />
                          Active
                        </label>
                      </div>
                      <ImagePickerField
                        compact
                        value={editingBrandLogo}
                        onChange={setEditingBrandLogo}
                        searchQuery={`${editingBrandName || brand.name} logo`}
                        maxKb={512}
                        onError={(msg) => setFeedback({ type: "err", text: msg })}
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingBrandId(null)}
                          className="rounded border border-outline-variant px-2.5 py-1 text-[11px] font-semibold"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch("/api/admin/models", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                kind: "brand",
                                id: brand.id,
                                name: editingBrandName.trim() || brand.name,
                                logoUrl: editingBrandLogo.trim() || null,
                                isActive: editingBrandActive,
                              }),
                            });
                            if (res.ok) {
                              setEditingBrandId(null);
                              setFeedback({
                                type: "ok",
                                text: `Updated ${editingBrandName || brand.name}.`,
                              });
                              await refreshModels();
                            }
                          }}
                          className="rounded bg-primary px-2.5 py-1 text-[11px] font-semibold text-on-primary"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {brand.models.length === 0 ? (
                    <p className="text-xs text-on-surface-variant">
                      No models yet
                    </p>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      {brand.models.map((m) => (
                        <div
                          key={m.id}
                          className="rounded-md border border-outline-variant bg-surface px-2.5 py-1.5 text-xs text-on-surface"
                        >
                          {editingModelId === m.id ? (
                            <div className="space-y-1.5">
                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  value={editingModelName}
                                  onChange={(e) =>
                                    setEditingModelName(e.target.value)
                                  }
                                  className="flex-1 rounded border border-outline-variant px-2 py-1 text-xs"
                                />
                                <input
                                  type="text"
                                  value={editingModelCode}
                                  onChange={(e) =>
                                    setEditingModelCode(e.target.value)
                                  }
                                  placeholder="Code"
                                  className="w-24 rounded border border-outline-variant px-2 py-1 text-xs"
                                />
                              </div>
                              <div className="flex items-center justify-between">
                                <label className="flex items-center gap-1 text-[11px] font-semibold">
                                  <input
                                    type="checkbox"
                                    checked={editingModelActive}
                                    onChange={(e) =>
                                      setEditingModelActive(e.target.checked)
                                    }
                                  />
                                  Active
                                </label>
                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setEditingModelId(null)}
                                    className="rounded border border-outline-variant px-2 py-0.5 text-[11px]"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const res = await fetch(
                                        "/api/admin/models",
                                        {
                                          method: "PATCH",
                                          headers: {
                                            "Content-Type": "application/json",
                                          },
                                          body: JSON.stringify({
                                            kind: "model",
                                            id: m.id,
                                            name:
                                              editingModelName.trim() || m.name,
                                            modelCode:
                                              editingModelCode.trim() || null,
                                            isActive: editingModelActive,
                                          }),
                                        }
                                      );
                                      if (res.ok) {
                                        setEditingModelId(null);
                                        setFeedback({
                                          type: "ok",
                                          text: `Updated model ${
                                            editingModelName || m.name
                                          }.`,
                                        });
                                        await refreshModels();
                                      }
                                    }}
                                    className="rounded bg-primary px-2 py-0.5 text-[11px] font-semibold text-on-primary"
                                  >
                                    Save
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2">
                              <span className={!m.isActive ? "line-through opacity-60" : ""}>
                                {m.name}
                                {m.modelCode ? ` (${m.modelCode})` : ""}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingModelId(m.id);
                                    setEditingModelName(m.name);
                                    setEditingModelCode(m.modelCode ?? "");
                                    setEditingModelActive(m.isActive);
                                  }}
                                  className="text-[11px] font-semibold text-primary hover:underline"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await fetch(
                                      `/api/admin/models?kind=model&id=${encodeURIComponent(
                                        m.id
                                      )}`,
                                      { method: "DELETE" }
                                    );
                                    if (res.ok) {
                                      setFeedback({
                                        type: "ok",
                                        text: `Removed model ${m.name}.`,
                                      });
                                      await refreshModels();
                                    }
                                  }}
                                  className="text-[11px] font-semibold text-error hover:underline"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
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
