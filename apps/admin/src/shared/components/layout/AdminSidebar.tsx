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
  Settings,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Tag,
  UserCog,
  Users,
  Warehouse,
  Grid2x2,
  Headset,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import { ADMIN_NAV_GROUPS, type AdminNavIcon } from "@/shared/config/admin-nav";

const ICON_MAP: Record<AdminNavIcon, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  customers: Users,
  employees: UserCog,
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
  support: Headset,
  reports: BarChart3,
  settings: Settings,
};

interface AdminSidebarProps {
  pendingB2BCount?: number;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function AdminSidebar({
  pendingB2BCount = 0,
  mobileOpen = false,
  onCloseMobile,
  collapsed = false,
  onToggleCollapse,
}: AdminSidebarProps) {
  const pathname = usePathname();

  const renderNavContent = (isCollapsed: boolean) => (
    <>
      <div
        className={`h-14 border-b border-slate-200 flex items-center shrink-0 ${
          isCollapsed ? "justify-center px-1.5" : "justify-between gap-2 px-3.5"
        }`}
      >
        <Link
          href="/"
          className="flex items-center gap-2 focus:outline-none min-w-0"
          title="VR Mall Admin Console"
        >
          <div className="w-7 h-7 rounded-full overflow-hidden border border-primary/20 bg-white p-0.5 shrink-0">
            <Image
              src="/vr-logo.png"
              alt="VR Mall Logo"
              width={24}
              height={24}
              unoptimized
              className="w-full h-full object-contain rounded-full"
              priority
            />
          </div>
          {!isCollapsed ? (
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-[13px] font-bold text-on-surface leading-tight truncate">
                VR Mall
              </span>
              <span className="font-label text-[9px] font-semibold text-primary tracking-wide">
                Admin
              </span>
            </div>
          ) : null}
        </Link>

        {!isCollapsed && onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="hidden lg:inline-flex items-center justify-center w-6 h-6 rounded text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
          >
            <PanelLeftClose className="w-3.5 h-3.5" />
          </button>
        ) : null}

        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden inline-flex items-center justify-center w-7 h-7 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
          >
            <X className="w-4 h-4" />
          </button>
        ) : null}
      </div>

      {isCollapsed && onToggleCollapse ? (
        <div className="hidden lg:flex justify-center py-1.5 border-b border-outline-variant">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="inline-flex items-center justify-center w-7 h-7 rounded text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      <nav
        aria-label="Admin Navigation"
        className={`flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col gap-3 ${
          isCollapsed ? "p-1.5" : "p-2"
        }`}
      >
        {ADMIN_NAV_GROUPS.map((group, groupIdx) => (
          <div key={group.title ?? `group-${groupIdx}`} className="flex flex-col gap-0.5">
            {!isCollapsed && group.title ? (
              <p className="px-2 font-label text-[9px] font-semibold text-on-surface-variant uppercase tracking-wider mb-0.5">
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
                  title={isCollapsed ? item.label : undefined}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center rounded-md text-[12px] transition-colors duration-150 ${
                    isCollapsed
                      ? "justify-center p-2"
                      : "justify-between gap-2 px-2 py-1"
                  } ${
                    isActive
                      ? "bg-primary text-on-primary font-semibold shadow-xs"
                      : "text-on-surface-variant hover:bg-surface-container-low hover:text-primary font-medium"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {!isCollapsed ? <span className="truncate">{item.label}</span> : null}
                  </span>

                  {!isCollapsed && item.badgeKey === "pendingB2B" && pendingB2BCount > 0 ? (
                    <span className="px-1.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-[10px] font-semibold tabular-nums shrink-0">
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
      {/* Desktop persistent collapsible sidebar */}
      <aside
        className={`hidden lg:flex shrink-0 h-screen bg-surface border-r border-outline-variant flex-col overflow-hidden transition-all duration-150 ${
          collapsed ? "w-14 min-w-14 max-w-14" : "w-52 min-w-52 max-w-52"
        }`}
      >
        {renderNavContent(collapsed)}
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
          <aside className="relative z-50 w-56 max-w-[85vw] bg-surface h-full border-r border-outline-variant flex flex-col shadow-xl">
            {renderNavContent(false)}
          </aside>
        </div>
      ) : null}
    </>
  );
}
