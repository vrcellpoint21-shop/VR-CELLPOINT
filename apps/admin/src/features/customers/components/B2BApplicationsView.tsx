"use client";

import { useEffect, useMemo, useState } from "react";
import type { B2BApplicationStatus } from "@prisma/client";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import {
  B2BApplicationRow,
  B2BApplicationsPayload,
  formatB2BStatusLabel,
} from "@/features/customers/services/b2b";

function statusBadgeClasses(status: B2BApplicationStatus): string {
  switch (status) {
    case "APPROVED":
      return "bg-success-container text-on-success-container";
    case "REJECTED":
      return "bg-error-container text-on-error-container";
    case "UNDER_REVIEW":
    case "ADDITIONAL_DOCUMENTS_REQUIRED":
      return "bg-info-container text-on-info-container";
    default:
      return "bg-warning-container text-on-warning-container";
  }
}

export function B2BApplicationsView() {
  const [data, setData] = useState<B2BApplicationsPayload>({
    counts: {
      pending: 0,
      underReview: 0,
      approved: 0,
      rejected: 0,
      docsRequired: 0,
    },
    applications: [],
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{
    label: string;
    fileUrl: string;
    fileName: string;
  } | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const loadApplications = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/b2b-applications");
      if (!res.ok) throw new Error("Failed to load applications");
      const json = (await res.json()) as B2BApplicationsPayload;
      setData(json);
      if (json.applications.length > 0 && !selectedId) {
        setSelectedId(json.applications[0].id);
        setReviewNotes(json.applications[0].reviewNotes ?? "");
      }
    } catch {
      setFeedback({ type: "err", text: "Unable to load B2B applications." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/b2b-applications")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load applications");
        return (await res.json()) as B2BApplicationsPayload;
      })
      .then((json) => {
        if (!cancelled) {
          setData(json);
          if (json.applications.length > 0) {
            setSelectedId(json.applications[0].id);
            setReviewNotes(json.applications[0].reviewNotes ?? "");
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFeedback({ type: "err", text: "Unable to load B2B applications." });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data.applications;
    return data.applications.filter(
      (app) =>
        app.businessName.toLowerCase().includes(q) ||
        (app.gstNumber ?? "").toLowerCase().includes(q) ||
        (app.panNumber ?? "").toLowerCase().includes(q) ||
        app.ownerName.toLowerCase().includes(q)
    );
  }, [data.applications, searchQuery]);

  const selectedApp: B2BApplicationRow | null = useMemo(() => {
    return (
      filteredApplications.find((a) => a.id === selectedId) ??
      filteredApplications[0] ??
      null
    );
  }, [filteredApplications, selectedId]);

  const handleDecision = async (status: B2BApplicationStatus) => {
    if (!selectedApp) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/b2b-applications/${selectedApp.id}/review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status, reviewNotes }),
        }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Review failed." });
        return;
      }
      setFeedback({
        type: "ok",
        text: `${selectedApp.businessName} marked as ${formatB2BStatusLabel(status)}.`,
      });
      await loadApplications();
    } catch {
      setFeedback({ type: "err", text: "Network error submitting review." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell
      pendingB2BCount={data.counts.pending}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              B2B Applications
            </h1>
            <p className="text-sm text-on-surface-variant">
              Verify GSTIN, PAN, and shop licenses before unlocking wholesale pricing.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-warning-container px-3 py-1 text-xs font-semibold text-on-warning-container tabular-nums">
              {data.counts.pending} Pending
            </span>
            <span className="rounded-full bg-success-container px-3 py-1 text-xs font-semibold text-on-success-container tabular-nums">
              {data.counts.approved} Approved
            </span>
            <span className="rounded-full bg-error-container px-3 py-1 text-xs font-semibold text-on-error-container tabular-nums">
              {data.counts.rejected} Rejected
            </span>
          </div>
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

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          {/* Applications Table */}
          <div className="xl:col-span-2 overflow-x-auto rounded-xl border border-outline-variant bg-surface shadow-sm">
            {loading ? (
              <div className="p-8 text-center text-sm text-on-surface-variant">
                Loading B2B applications...
              </div>
            ) : filteredApplications.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-semibold text-on-surface">
                  No B2B applications found
                </p>
                <p className="mt-1 text-xs text-on-surface-variant">
                  Business applications submitted from the mobile app will appear here for GST/PAN verification.
                </p>
              </div>
            ) : (
              <table className="w-full border-collapse text-left">
                <thead className="border-b border-outline-variant bg-surface-container-low">
                  <tr>
                    <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Business Name</th>
                    <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">GSTIN</th>
                    <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Type</th>
                    <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {filteredApplications.map((app) => {
                    const isSelected = selectedApp?.id === app.id;
                    return (
                      <tr
                        key={app.id}
                        onClick={() => {
                          setSelectedId(app.id);
                          setReviewNotes(app.reviewNotes ?? "");
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-surface-container-low"
                            : "hover:bg-surface-container-low/60"
                        }`}
                      >
                        <td className="px-4 py-3 text-sm font-semibold text-on-surface">
                          <span className={isSelected ? "text-primary" : ""}>
                            {app.businessName}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-on-surface">
                          {app.gstNumber ?? "â€”"}
                        </td>
                        <td className="px-4 py-3 text-sm text-on-surface-variant">
                          {app.businessType}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClasses(
                              app.status
                            )}`}
                          >
                            {formatB2BStatusLabel(app.status)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Inspection Card */}
          <aside className="flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-on-surface">
                Verification Details
              </h2>
              {selectedApp ? (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClasses(
                    selectedApp.status
                  )}`}
                >
                  {formatB2BStatusLabel(selectedApp.status)}
                </span>
              ) : null}
            </div>

            {!selectedApp ? (
              <p className="text-sm text-on-surface-variant">
                Select a B2B application to inspect business details and uploaded documents.
              </p>
            ) : (
              <>
                <dl className="divide-y divide-outline-variant text-sm">
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-xs text-on-surface-variant">Shop Name</dt>
                    <dd className="font-semibold text-on-surface text-right">
                      {selectedApp.businessName}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-xs text-on-surface-variant">Owner</dt>
                    <dd className="font-medium text-on-surface text-right">
                      {selectedApp.ownerName}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-xs text-on-surface-variant">GSTIN</dt>
                    <dd className="font-mono text-xs text-primary">
                      {selectedApp.gstNumber ?? "Not provided"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-xs text-on-surface-variant">PAN</dt>
                    <dd className="font-mono text-xs text-on-surface">
                      {selectedApp.panNumber ?? "Not provided"}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-col gap-2">
                  <p className="text-xs font-semibold text-on-surface">
                    Uploaded Documents
                  </p>
                  {selectedApp.documents.length === 0 ? (
                    <p className="text-xs text-on-surface-variant">
                      No documents uploaded.
                    </p>
                  ) : (
                    (() => {
                      let shopImageCount = 0;
                      return selectedApp.documents.map((doc) => {
                        const typeKey = doc.documentType.toUpperCase();
                        let label = doc.documentType;
                        if (typeKey === "GST_CERTIFICATE") {
                          label = "GST Document";
                        } else if (typeKey === "SHOP_LICENSE") {
                          label = "Shop Act / Trade License";
                        } else if (typeKey === "SHOP_IMAGE") {
                          shopImageCount += 1;
                          label = `Shop Image ${shopImageCount}`;
                        }
                        const isImageUrl =
                          doc.fileUrl.startsWith("data:image/") ||
                          doc.fileUrl.startsWith("http");

                        return (
                          <div
                            key={doc.id}
                            className="flex items-center justify-between gap-3 rounded-lg border border-outline-variant bg-surface-container-low p-2 text-xs"
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                              {isImageUrl ? (
                                <img
                                  src={doc.fileUrl}
                                  alt={label}
                                  className="h-11 w-11 shrink-0 rounded-md border border-outline-variant bg-white object-cover"
                                />
                              ) : null}
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-on-surface">
                                  {label}
                                </p>
                                <p className="truncate text-[11px] text-on-surface-variant">
                                  {doc.fileName}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  label,
                                  fileUrl: doc.fileUrl,
                                  fileName: doc.fileName,
                                })
                              }
                              className="shrink-0 rounded-md bg-primary/10 px-2.5 py-1.5 font-semibold text-primary hover:bg-primary/20"
                            >
                              View
                            </button>
                          </div>
                        );
                      });
                    })()
                  )}
                </div>

                <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
                  Review Notes
                  <textarea
                    rows={2}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Optional verification remarks..."
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface"
                  />
                </label>

                <div
                  className={`grid gap-2 pt-1 ${
                    selectedApp.status === "APPROVED"
                      ? "grid-cols-2"
                      : "grid-cols-3"
                  }`}
                >
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleDecision("REJECTED")}
                    className="rounded-lg bg-error-container px-3 py-2 text-xs font-semibold text-on-error-container disabled:opacity-60"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() =>
                      void handleDecision("ADDITIONAL_DOCUMENTS_REQUIRED")
                    }
                    className="rounded-lg bg-warning-container px-3 py-2 text-xs font-semibold text-on-warning-container disabled:opacity-60"
                  >
                    Reupload Document
                  </button>
                  {selectedApp.status !== "APPROVED" ? (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleDecision("APPROVED")}
                      className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-on-primary hover:bg-secondary disabled:opacity-60"
                    >
                      Approve
                    </button>
                  ) : null}
                </div>
              </>
            )}
          </aside>
        </div>
      </div>

      {/* Document / Image Preview Modal */}
      {previewDoc ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-outline-variant px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-on-surface">
                  {previewDoc.label}
                </h3>
                <p className="text-xs text-on-surface-variant">
                  {previewDoc.fileName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="rounded-lg bg-surface-container-low px-3 py-1.5 text-xs font-semibold text-on-surface hover:bg-outline-variant/40"
              >
                Close
              </button>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-950/5 p-4">
              {previewDoc.fileUrl.startsWith("data:image/") ||
              previewDoc.fileUrl.startsWith("http") ? (
                <img
                  src={previewDoc.fileUrl}
                  alt={previewDoc.label}
                  className="max-h-[72vh] w-auto rounded-lg object-contain"
                />
              ) : (
                <div className="rounded-xl border border-outline-variant bg-surface p-6 text-center text-xs text-on-surface-variant">
                  Preview unavailable for legacy path: {previewDoc.fileUrl}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
