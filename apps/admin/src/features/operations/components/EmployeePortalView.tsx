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
  { key: "categories", label: "Categories & Models", readPerm: "categories.read", writePerm: "categories.write", icon: Grid2x2 },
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
    void loadMe();
  }, []);

  const authorizedModules = useMemo(() => {
    if (!employee) return [];
    const set = new Set(employee.permissions);
    return PORTAL_MODULES.filter((m) => set.has(m.readPerm));
  }, [employee]);

  useEffect(() => {
    if (authorizedModules.length === 0) {
      setActiveKey("");
      return;
    }
    if (!authorizedModules.some((m) => m.key === activeKey)) {
      setActiveKey(authorizedModules[0].key);
    }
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

  const activeMod = authorizedModules.find((m) => m.key === activeKey);
  const isReadOnlyModule =
    activeMod?.writePerm && !employee.permissions.includes(activeMod.writePerm);

  return (
    <div className="min-h-screen flex bg-background text-on-background">
      {/* Employee Sidebar — strictly filtered to authorized modules */}
      <aside className="w-64 shrink-0 border-r border-outline-variant bg-surface flex flex-col">
        <div className="border-b border-outline-variant px-4 py-4">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            Employee Panel
          </p>
          <p className="mt-1 text-sm font-bold text-on-surface">
            {employee.fullName}
          </p>
          <p className="font-mono text-[11px] font-semibold text-on-surface-variant">
            {employee.employeeId}
            {employee.designation ? ` • ${employee.designation}` : ""}
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {authorizedModules.map((mod) => {
            const Icon = mod.icon;
            const active = mod.key === activeKey;
            return (
              <button
                key={mod.key}
                type="button"
                onClick={() => setActiveKey(mod.key)}
                className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                  active
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{mod.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-outline-variant p-3 space-y-2">
          <button
            type="button"
            onClick={() => void loadMe()}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-outline-variant px-3 py-2 text-xs font-semibold text-on-surface hover:border-primary"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Permissions
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Authorized Workspace */}
      <main className="flex-1 min-w-0 p-6 space-y-4 overflow-y-auto">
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

        {activeKey === "dashboard" ? <DashboardView /> : null}
        {activeKey === "customers" ? <CustomersView /> : null}
        {activeKey === "b2b" ? <B2BApplicationsView /> : null}
        {activeKey === "categories" ? <CategoriesBrandsView /> : null}
        {activeKey === "brands" ? <BrandsView /> : null}
        {activeKey === "products" ? <ProductsView /> : null}
        {activeKey === "models" ? <MobileModelsView /> : null}
        {activeKey === "inventory" ? <InventoryView /> : null}
        {activeKey === "pricing" ? <PricingView /> : null}
        {activeKey === "orders" ? <OrdersView /> : null}
        {activeKey === "warehouse" ? <WarehouseView /> : null}
        {activeKey === "returns" ? <ReturnsView /> : null}
        {activeKey === "payments" ? <PaymentsView /> : null}
        {activeKey === "promotions" ? <PromotionsView /> : null}
        {activeKey === "banners" ? <BannersView /> : null}
        {activeKey === "support" ? <SupportView /> : null}
        {activeKey === "reports" ? <ReportsView /> : null}
      </main>
    </div>
  );
}
