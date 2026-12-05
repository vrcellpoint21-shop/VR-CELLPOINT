"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BadgeCheck,
  Image as ImageIcon,
  LayoutDashboard,
  Megaphone,
  Package,
  CreditCard,
  QrCode,
  RotateCcw,
  ScrollText,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Tag,
  Users,
  Warehouse,
  Grid2x2,
  Headset,
  Truck,
  X,
} from "lucide-react";
import { ADMIN_NAV_GROUPS, type AdminNavIcon } from "@/lib/admin-nav";

const ICON_MAP: Record<AdminNavIcon, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  customers: Users,
  b2b: ShieldCheck,
  categories: Grid2x2,
  brands: BadgeCheck,
  products: Package,
  models: Smartphone,
  inventory: Warehouse,
  pricing: Tag,
  orders: ShoppingBag,
  warehouse: QrCode,
  returns: RotateCcw,
  payments: CreditCard,
  promotions: Megaphone,
  banners: ImageIcon,
  shipping: Truck,
  support: Headset,
  reports: BarChart3,
  auditLogs: ScrollText,
  settings: Settings,
};

interface AdminSidebarProps {
  pendingB2BCount?: number;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function AdminSidebar({
  pendingB2BCount = 0,
  mobileOpen = false,
  onCloseMobile,
}: AdminSidebarProps) {
  const pathname = usePathname();

  const navContent = (
    <>
      <div className="h-16 px-4 border-b border-outline-variant flex items-center justify-between gap-2 shrink-0">
        <Link href="/" className="flex items-center gap-2.5 focus:outline-none">
          <div className="w-9 h-9 rounded-full overflow-hidden border border-primary/20 bg-white p-0.5 shrink-0">
            <Image
              src="/vr-logo.png"
              alt="VRCELL POINT Logo"
              width={32}
              height={32}
              unoptimized
              className="w-full h-full object-contain rounded-full"
              priority
            />
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-base font-bold text-on-surface leading-tight">
              VRCELL POINT
            </span>
            <span className="font-label text-[11px] font-semibold text-primary tracking-wide">
              Admin Console
            </span>
          </div>
        </Link>

        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
          >
            <X className="w-5 h-5" />
          </button>
        ) : null}
      </div>

      <nav
        aria-label="Admin Navigation"
        className="flex-1 overflow-y-auto p-3 flex flex-col gap-5"
      >
        {ADMIN_NAV_GROUPS.map((group, groupIdx) => (
          <div key={group.title ?? `group-${groupIdx}`} className="flex flex-col gap-1">
            {group.title ? (
              <p className="px-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider mb-1">
                {group.title}
              </p>
            ) : null}

            {group.items.map((item) => {
              const Icon = ICON_MAP[item.icon];
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onCloseMobile}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-sm transition-colors duration-150 ${
                    isActive
                      ? "bg-primary text-on-primary font-semibold shadow-xs"
                      : "text-on-surface-variant hover:bg-surface-container-low hover:text-primary font-medium"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>

                  {item.badgeKey === "pendingB2B" && pendingB2BCount > 0 ? (
                    <span className="px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-[11px] font-semibold tabular-nums shrink-0">
                      {pendingB2BCount}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 min-h-screen bg-surface border-r border-outline-variant flex-col">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Admin Navigation Drawer"
        >
          <div
            className="fixed inset-0 bg-on-surface/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-surface h-full border-r border-outline-variant flex flex-col shadow-xl">
            {navContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
