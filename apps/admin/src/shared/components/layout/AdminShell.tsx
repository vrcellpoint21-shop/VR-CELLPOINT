"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AdminSidebar } from "./AdminSidebar";
import { AdminTopbar } from "./AdminTopbar";

interface AdminShellProps {
  children: React.ReactNode;
  pendingB2BCount?: number;
  alertCount?: number;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
}

export function AdminShell({
  children,
  pendingB2BCount = 0,
  alertCount = 0,
  searchQuery,
  onSearchChange,
}: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      try {
        const saved = window.localStorage.getItem("vrmall-sidebar-collapsed");
        if (saved === "1") setSidebarCollapsed(true);
      } catch {
        // Ignore storage errors
      }
    });
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  const handleToggleCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("vrmall-sidebar-collapsed", next ? "1" : "0");
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (pathname === "/employee" || pathname?.startsWith("/employee/")) {
    return <div className="flex flex-col gap-6">{children}</div>;
  }

  return (
    <div className="h-dvh overflow-hidden flex bg-background text-on-background">
      <AdminSidebar
        pendingB2BCount={pendingB2BCount}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleCollapse}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <AdminTopbar
          onOpenMobileMenu={() => setMobileOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          alertCount={alertCount}
        />

        <main className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain p-3 sm:p-4 lg:p-5 flex flex-col gap-4 max-w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
