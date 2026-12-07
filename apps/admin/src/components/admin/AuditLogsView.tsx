"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminShell } from "./AdminShell";

interface AuditLogEntry {
  id: string;
  actorType: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
}

type EventFilter =
  | "ALL"
  | "B2B_APPROVALS"
  | "INVENTORY"
  | "PRICING"
  | "ORDERS";

const EVENT_FILTERS: { key: EventFilter; label: string }[] = [
  { key: "ALL", label: "All Events" },
  { key: "B2B_APPROVALS", label: "B2B Approvals" },
  { key: "INVENTORY", label: "Inventory" },
  { key: "PRICING", label: "Pricing" },
  { key: "ORDERS", label: "Orders" },
];

function matchesEventFilter(log: AuditLogEntry, filter: EventFilter): boolean {
  if (filter === "ALL") return true;
  const hay = `${log.action} ${log.entityType}`.toUpperCase();
  if (filter === "B2B_APPROVALS") {
    return (
      hay.includes("B2B") ||
      hay.includes("BUSINESS") ||
      hay.includes("CUSTOMER") ||
      hay.includes("APPROV") ||
      hay.includes("REJECT")
    );
  }
  if (filter === "INVENTORY") {
    return (
      hay.includes("INVENTORY") ||
      hay.includes("STOCK") ||
      hay.includes("WAREHOUSE") ||
      hay.includes("DISPATCH")
    );
  }
  if (filter === "PRICING") {
    return (
      hay.includes("PRICE") ||
      hay.includes("PRODUCT") ||
      hay.includes("PROMOTION") ||
      hay.includes("COUPON")
    );
  }
  if (filter === "ORDERS") {
    return (
      hay.includes("ORDER") ||
      hay.includes("RETURN") ||
      hay.includes("REFUND")
    );
  }
  return true;
}

export function AuditLogsView() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<EventFilter>("ALL");

  useEffect(() => {
    fetch("/api/admin/reports")
      .then(async (res) => {
        const json = (await res.json()) as {
          auditLogs?: AuditLogEntry[];
          error?: string;
        };
        if (!res.ok) {
          setErrorMsg(json.error ?? "Unable to load audit logs.");
          return;
        }
        setLogs(json.auditLogs ?? []);
      })
      .catch(() => {
        setErrorMsg("Network error loading audit logs.");
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      if (!matchesEventFilter(log, activeFilter)) return false;
      if (!q) return true;
      return (
        log.actorType.toLowerCase().includes(q) ||
        log.actorId.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.entityType.toLowerCase().includes(q) ||
        log.entityId.toLowerCase().includes(q)
      );
    });
  }, [logs, searchQuery, activeFilter]);

  const handleExportCsv = () => {
    const header = "Timestamp,Actor Type,Actor ID,Action,Target Entity,Entity ID";
    const rows = filteredLogs.map((l) =>
      [
        l.createdAt,
        l.actorType,
        l.actorId,
        l.action,
        l.entityType,
        l.entityId,
      ]
        .map((val) => `"${String(val).replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `vrshop1-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Admin Audit Logs
            </h1>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Immutable security &amp; operational trail across B2B approvals,
              inventory, pricing, and orders.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredLogs.length === 0}
            className="rounded-lg border border-outline-variant bg-surface px-4 py-2 text-xs font-semibold text-on-surface hover:border-primary disabled:opacity-50"
          >
            Export Logs
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface p-4">
          <div className="flex flex-wrap items-center gap-2">
            {EVENT_FILTERS.map((pill) => {
              const active = activeFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setActiveFilter(pill.key)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container-low text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search actor, action, target, or ID..."
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary sm:w-72"
          />
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
            {errorMsg}
          </div>
        )}

        <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-outline-variant bg-surface-container-low text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Admin User</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Entity ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-on-surface-variant"
                    >
                      Loading audit logs...
                    </td>
                  </tr>
                ) : filteredLogs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-on-surface-variant"
                    >
                      No audit events match the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => (
                    <tr
                      key={log.id}
                      className="hover:bg-surface-container-low/60"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-on-surface-variant">
                        {new Date(log.createdAt).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-on-surface">
                          {log.actorType}
                        </span>
                        <span className="ml-1.5 font-mono text-[11px] text-on-surface-variant">
                          {log.actorId.slice(0, 8)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-md bg-surface-container-low px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-on-surface">
                        {log.entityType}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant">
                        {log.entityId}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
