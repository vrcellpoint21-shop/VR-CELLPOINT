"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, Menu, Search } from "lucide-react";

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

export function AdminTopbar({
  onOpenMobileMenu,
  searchQuery = "",
  onSearchChange,
  alertCount = 0,
}: AdminTopbarProps) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [admin, setAdmin] = useState<AdminSummary | null>(null);

  const loadAdmin = () => {
    fetch("/api/admin/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { admin?: AdminSummary } | null) => {
        if (json?.admin) {
          setAdmin(json.admin);
        }
      })
      .catch(() => undefined);
  };

  useEffect(() => {
    loadAdmin();
    const handler = () => loadAdmin();
    window.addEventListener("vrshop1-admin-profile-updated", handler);
    return () => window.removeEventListener("vrshop1-admin-profile-updated", handler);
  }, []);

  const displayName = admin?.fullName || "Admin";
  const displayRole = admin?.roleName || "Super Admin";

  return (
    <header className="h-16 bg-surface border-b border-outline-variant px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
        >
          <Menu className="w-5 h-5" />
        </button>

        <label className="relative flex items-center w-full">
          <Search
            aria-hidden="true"
            className="w-[18px] h-[18px] text-on-surface-variant absolute left-3 pointer-events-none"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search orders, SKUs, B2B GSTIN..."
            aria-label="Search orders, SKUs, or B2B GSTIN"
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </label>
      </div>

      <div className="flex items-center gap-4 relative">
        <button
          type="button"
          onClick={() => setNotificationsOpen((prev) => !prev)}
          aria-label="Notifications"
          aria-expanded={notificationsOpen}
          className="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container-low text-on-surface hover:bg-primary-container hover:text-primary transition-colors"
        >
          <Bell className="w-[18px] h-[18px]" />
          {alertCount > 0 ? (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-secondary-purple" />
          ) : null}
        </button>

        {notificationsOpen ? (
          <div
            role="region"
            aria-label="Admin notifications"
            className="absolute right-0 top-12 w-72 rounded-xl border border-outline-variant bg-surface p-3 shadow-lg z-30"
          >
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant">
              <span className="font-title text-sm font-semibold text-on-surface">
                Notifications
              </span>
              <button
                type="button"
                onClick={() => setNotificationsOpen(false)}
                className="text-xs font-medium text-primary hover:underline"
              >
                Close
              </button>
            </div>
            <p className="pt-3 pb-1 text-xs text-on-surface-variant">
              {alertCount > 0
                ? `${alertCount} active operational alert(s) require attention.`
                : "No unread notifications."}
            </p>
          </div>
        ) : null}

        <Link
          href="/profile"
          className="flex items-center gap-2.5 pl-4 border-l border-outline-variant hover:opacity-85 transition-opacity"
        >
          {admin?.avatarUrl ? (
            <img
              src={admin.avatarUrl}
              alt={displayName}
              className="w-9 h-9 rounded-full object-cover border border-outline-variant"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-sm font-bold">
              {getInitials(displayName)}
            </div>
          )}
          <div className="hidden sm:flex flex-col">
            <span className="font-title text-sm font-semibold text-on-surface leading-tight">
              {displayName}
            </span>
            <span className="text-xs text-on-surface-variant">{displayRole}</span>
          </div>
        </Link>
      </div>
    </header>
  );
}
