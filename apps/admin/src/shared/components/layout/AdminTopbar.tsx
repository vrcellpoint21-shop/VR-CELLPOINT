"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, Menu, Search, Settings } from "lucide-react";

interface AdminTopbarProps {
  onOpenMobileMenu: () => void;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  alertCount?: number;
}

interface AdminSummary {
  fullName: string;
  email: string;
  avatarUrl?: string;
  roleName?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

let cachedAdminSummary: { data: AdminSummary; fetchedAt: number } | null = null;
const ADMIN_CACHE_TTL_MS = 60_000;

export function AdminTopbar({
  onOpenMobileMenu,
  searchQuery = "",
  onSearchChange,
  alertCount = 0,
}: AdminTopbarProps) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [admin, setAdmin] = useState<AdminSummary | null>(
    () => cachedAdminSummary?.data ?? null
  );

  useEffect(() => {
    let cancelled = false;
    const fetchProfile = (force: boolean) => {
      if (
        !force &&
        cachedAdminSummary &&
        Date.now() - cachedAdminSummary.fetchedAt < ADMIN_CACHE_TTL_MS
      ) {
        const cached = cachedAdminSummary.data;
        Promise.resolve().then(() => {
          if (!cancelled) setAdmin(cached);
        });
        return;
      }
      fetch("/api/admin/auth/me")
        .then((res) => (res.ok ? res.json() : null))
        .then((json: { admin?: AdminSummary } | null) => {
          if (!cancelled && json?.admin) {
            cachedAdminSummary = { data: json.admin, fetchedAt: Date.now() };
            setAdmin(json.admin);
          }
        })
        .catch(() => undefined);
    };

    fetchProfile(false);
    const handler = () => {
      cachedAdminSummary = null;
      fetchProfile(true);
    };
    window.addEventListener("vrmall-admin-profile-updated", handler);
    return () => {
      cancelled = true;
      window.removeEventListener("vrmall-admin-profile-updated", handler);
    };
  }, []);

  const displayName = admin?.fullName || "Admin";
  const displayRole = admin?.roleName || "Super Admin";

  return (
    <header className="h-14 shrink-0 bg-surface border-b border-slate-200 px-3 lg:px-5 flex items-center justify-between gap-3 sticky top-0 z-20">
      <div className="flex items-center gap-2 flex-1 max-w-xs min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-50 shrink-0"
        >
          <Menu className="w-4 h-4" />
        </button>

        <label className="relative flex items-center w-full min-w-0">
          <Search
            aria-hidden="true"
            className="w-3.5 h-3.5 text-on-surface-variant absolute left-2.5 pointer-events-none"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search..."
            aria-label="Search orders, SKUs, or B2B GSTIN"
            className="h-7 w-full bg-surface-container-low border border-outline-variant rounded-md pl-8 pr-2.5 text-[12px] text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </label>
      </div>

      <div className="flex items-center gap-2 relative shrink-0">
        <Link
          href="/settings"
          title="Settings"
          aria-label="Settings"
          className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-surface-container-low text-on-surface hover:bg-primary-container hover:text-primary transition-colors"
        >
          <Settings className="w-3.5 h-3.5" />
        </Link>

        <button
          type="button"
          onClick={() => setNotificationsOpen((prev) => !prev)}
          aria-label="Notifications"
          aria-expanded={notificationsOpen}
          className="relative inline-flex items-center justify-center w-7 h-7 rounded-full bg-surface-container-low text-on-surface hover:bg-primary-container hover:text-primary transition-colors"
        >
          <Bell className="w-3.5 h-3.5" />
          {alertCount > 0 ? (
            <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-secondary-purple" />
          ) : null}
        </button>

        {notificationsOpen ? (
          <div
            role="region"
            aria-label="Admin notifications"
            className="absolute right-0 top-9 w-64 rounded-lg border border-outline-variant bg-surface p-2.5 shadow-lg z-30"
          >
            <div className="flex items-center justify-between pb-1.5 border-b border-outline-variant">
              <span className="font-title text-xs font-semibold text-on-surface">
                Notifications
              </span>
              <button
                type="button"
                onClick={() => setNotificationsOpen(false)}
                className="text-[11px] font-medium text-primary hover:underline"
              >
                Close
              </button>
            </div>
            <p className="pt-2 pb-1 text-[11px] text-on-surface-variant">
              {alertCount > 0
                ? `${alertCount} active operational alert(s) require attention.`
                : "No unread notifications."}
            </p>
          </div>
        ) : null}

        <Link
          href="/profile"
          className="flex items-center gap-2 pl-2.5 border-l border-outline-variant hover:opacity-85 transition-opacity"
        >
          <div className="w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-[11px] font-bold">
            {getInitials(displayName)}
          </div>
          <div className="hidden sm:flex flex-col">
            <span className="font-title text-[12px] font-semibold text-on-surface leading-tight">
              {displayName}
            </span>
            <span className="text-[10px] text-on-surface-variant leading-tight">{displayRole}</span>
          </div>
        </Link>
      </div>
    </header>
  );
}
