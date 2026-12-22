"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  BarChart3,
  CreditCard,
  Grid2x2,
  Headset,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Package,
  QrCode,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Tag,
  Users,
  Warehouse,
} from "lucide-react";
import { DashboardView } from "@/features/dashboard/components/DashboardView";
import { CustomersView } from "@/features/customers/components/CustomersView";
import { B2BApplicationsView } from "@/features/customers/components/B2BApplicationsView";
import { CategoriesBrandsView } from "@/features/catalog/components/CategoriesBrandsView";
import { BrandsView } from "@/features/catalog/components/BrandsView";
import { ProductsView } from "@/features/catalog/components/ProductsView";
import { MobileModelsView } from "@/features/catalog/components/MobileModelsView";
import { InventoryView } from "@/features/catalog/components/InventoryView";
import { PricingView } from "@/features/catalog/components/PricingView";
import { OrdersView } from "@/features/orders/components/OrdersView";
import { WarehouseView } from "@/features/orders/components/WarehouseView";
import { ReturnsView } from "@/features/orders/components/ReturnsView";
import { PaymentsView } from "@/features/orders/components/PaymentsView";
import { PromotionsView } from "@/features/marketing/components/PromotionsView";
import { BannersView } from "@/features/marketing/components/BannersView";
import { SupportView } from "@/features/operations/components/SupportView";
import { ReportsView } from "@/features/operations/components/ReportsView";

interface EmployeeProfile {
  id: string;
  employeeId: string;
  fullName: string;
  department: string | null;
  designation: string | null;
  permissions: string[];
}

interface PortalModule {
  key: string;
  label: string;
  readPerm: string;
  writePerm?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PORTAL_MODULES: PortalModule[] = [
  { key: "dashboard", label: "Dashboard", readPerm: "dashboard.read", icon: LayoutDashboard },
  { key: "customers", label: "Customers", readPerm: "customers.read", writePerm: "customers.write", icon: Users },
  { key: "b2b", label: "B2B Applications", readPerm: "b2b.read", writePerm: "b2b.write", icon: ShieldCheck },
  { key: "categories", label: "Categories & Subcategories", readPerm: "categories.read", writePerm: "categories.write", icon: Grid2x2 },
  { key: "brands", label: "Brands", readPerm: "brands.read", writePerm: "brands.write", icon: BadgeCheck },
  { key: "products", label: "Products", readPerm: "products.read", writePerm: "products.write", icon: Package },
  { key: "models", label: "Mobile Models", readPerm: "models.read", writePerm: "models.write", icon: Smartphone },
  { key: "inventory", label: "Inventory", readPerm: "inventory.read", writePerm: "inventory.write", icon: Warehouse },
  { key: "pricing", label: "Pricing", readPerm: "pricing.read", writePerm: "pricing.write", icon: Tag },
  { key: "orders", label: "Orders", readPerm: "orders.read", writePerm: "orders.write", icon: ShoppingBag },
  { key: "warehouse", label: "Dispatch Queue", readPerm: "orders.read", writePerm: "orders.write", icon: QrCode },
  { key: "returns", label: "Returns & Refunds", readPerm: "returns.read", writePerm: "returns.write", icon: RotateCcw },
  { key: "payments", label: "Payments", readPerm: "payments.read", writePerm: "payments.write", icon: CreditCard },
  { key: "promotions", label: "Coupons & Offers", readPerm: "promotions.read", writePerm: "promotions.write", icon: Megaphone },
  { key: "banners", label: "Banner Management", readPerm: "banners.read", writePerm: "banners.write", icon: ImageIcon },
  { key: "support", label: "Support & RMA", readPerm: "support.read", writePerm: "support.write", icon: Headset },
  { key: "reports", label: "Reports", readPerm: "reports.read", icon: BarChart3 },
];

export function EmployeePortalView() {
  const router = useRouter();
  const [employee, setEmployee] = useState<EmployeeProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeKey, setActiveKey] = useState<string>("");

  const loadMe = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/employee/auth/me");
      if (!res.ok) {
        router.replace("/employee/login");
        return;
      }
      const json = (await res.json()) as { employee?: EmployeeProfile };
      if (!json.employee) {
        router.replace("/employee/login");
        return;
      }
      setEmployee(json.employee);
    } catch {
      router.replace("/employee/login");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/employee/auth/me")
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          router.replace("/employee/login");
          return;
        }
        const json = (await res.json()) as { employee?: EmployeeProfile };
        if (cancelled) return;
        if (!json.employee) {
          router.replace("/employee/login");
          return;
        }
        setEmployee(json.employee);
      })
      .catch(() => {
        if (!cancelled) router.replace("/employee/login");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const authorizedModules = useMemo(() => {
    if (!employee) return [];
    const set = new Set(employee.permissions);
    return PORTAL_MODULES.filter((m) => set.has(m.readPerm));
  }, [employee]);

  const resolvedActiveKey = useMemo(() => {
    if (authorizedModules.length === 0) return "";
    if (authorizedModules.some((m) => m.key === activeKey)) return activeKey;
    return authorizedModules[0].key;
  }, [authorizedModules, activeKey]);

  const handleLogout = async () => {
    await fetch("/api/employee/auth/logout", { method: "POST" });
    router.replace("/employee/login");
  };

  if (loading || !employee) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-container-low">
        <p className="text-sm font-semibold text-on-surface-variant">
          Loading Employee Workspace...
        </p>
      </div>
    );
  }

  const activeMod = authorizedModules.find((m) => m.key === resolvedActiveKey);
  const isReadOnlyModule =
    activeMod?.writePerm && !employee.permissions.includes(activeMod.writePerm);

  return (
    <div className="h-dvh overflow-hidden flex flex-col lg:flex-row bg-background text-on-background">
      {/* Mobile Top Header & Horizontal Module Switcher */}
      <div className="lg:hidden shrink-0 border-b border-outline-variant bg-surface">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
              Employee Panel
            </p>
            <p className="truncate text-xs font-bold text-on-surface">
              {employee.fullName} ({employee.employeeId})
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void loadMe()}
              aria-label="Refresh Permissions"
              className="rounded-md border border-outline-variant p-1.5 text-on-surface hover:border-primary"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700"
            >
              <LogOut className="h-3 w-3" />
              Sign Out
            </button>
          </div>
        </div>
        <div className="flex gap-1.5 overflow-x-auto px-3 pb-2">
          {authorizedModules.map((mod) => {
            const Icon = mod.icon;
            const active = mod.key === resolvedActiveKey;
            return (
              <button
                key={mod.key}
                type="button"
                onClick={() => setActiveKey(mod.key)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  active
                    ? "bg-primary text-on-primary"
                    : "border border-outline-variant bg-surface text-on-surface-variant"
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span>{mod.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Employee Sidebar — strictly filtered to authorized modules */}
      <aside className="hidden lg:flex w-52 shrink-0 border-r border-outline-variant bg-surface flex-col h-full overflow-hidden">
        <div className="border-b border-outline-variant px-3 py-3 shrink-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
            Employee Panel
          </p>
          <p className="mt-0.5 truncate text-[13px] font-bold text-on-surface">
            {employee.fullName}
          </p>
          <p className="font-mono text-[11px] font-semibold text-on-surface-variant truncate">
            {employee.employeeId}
            {employee.designation ? ` • ${employee.designation}` : ""}
          </p>
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto p-2 space-y-0.5">
          {authorizedModules.map((mod) => {
            const Icon = mod.icon;
            const active = mod.key === resolvedActiveKey;
            return (
              <button
                key={mod.key}
                type="button"
                onClick={() => setActiveKey(mod.key)}
                className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] font-semibold transition ${
                  active
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{mod.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-outline-variant p-2.5 space-y-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void loadMe()}
            className="w-full flex items-center justify-center gap-1.5 rounded-md border border-outline-variant px-2.5 py-1.5 text-[11px] font-semibold text-on-surface hover:border-primary"
          >
            <RefreshCw className="h-3 w-3" />
            Refresh Permissions
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center justify-center gap-1.5 rounded-md bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
          >
            <LogOut className="h-3 w-3" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Authorized Workspace */}
      <main className="flex-1 min-w-0 p-3 sm:p-4 lg:p-5 space-y-4 overflow-y-auto overflow-x-hidden">
        {isReadOnlyModule ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800">
            Read-Only Access: You are authorized to view {activeMod?.label}, while
            editing/write actions are disabled by Admin.
          </div>
        ) : null}

        {authorizedModules.length === 0 ? (
          <div className="mx-auto mt-16 max-w-md rounded-2xl border border-outline-variant bg-surface p-8 text-center space-y-3">
            <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" />
            <h2 className="text-lg font-bold text-on-surface">
              No Modules Authorized Yet
            </h2>
            <p className="text-xs text-on-surface-variant">
              Ask your Admin to enable module permissions for{" "}
              <span className="font-mono font-bold">{employee.employeeId}</span> in
              Employee Management, then click Refresh Permissions.
            </p>
          </div>
        ) : null}

        {resolvedActiveKey === "dashboard" ? <DashboardView /> : null}
        {resolvedActiveKey === "customers" ? <CustomersView /> : null}
        {resolvedActiveKey === "b2b" ? <B2BApplicationsView /> : null}
        {resolvedActiveKey === "categories" ? <CategoriesBrandsView /> : null}
        {resolvedActiveKey === "brands" ? <BrandsView /> : null}
        {resolvedActiveKey === "products" ? <ProductsView /> : null}
        {resolvedActiveKey === "models" ? <MobileModelsView /> : null}
        {resolvedActiveKey === "inventory" ? <InventoryView /> : null}
        {resolvedActiveKey === "pricing" ? <PricingView /> : null}
        {resolvedActiveKey === "orders" ? <OrdersView /> : null}
        {resolvedActiveKey === "warehouse" ? <WarehouseView /> : null}
        {resolvedActiveKey === "returns" ? <ReturnsView /> : null}
        {resolvedActiveKey === "payments" ? <PaymentsView /> : null}
        {resolvedActiveKey === "promotions" ? <PromotionsView /> : null}
        {resolvedActiveKey === "banners" ? <BannersView /> : null}
        {resolvedActiveKey === "support" ? <SupportView /> : null}
        {resolvedActiveKey === "reports" ? <ReportsView /> : null}
      </main>
    </div>
  );
}
