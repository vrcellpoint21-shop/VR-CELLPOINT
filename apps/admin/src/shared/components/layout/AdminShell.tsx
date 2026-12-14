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
    <div className="min-h-screen flex bg-background text-on-background">
      <AdminSidebar
        pendingB2BCount={pendingB2BCount}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <AdminTopbar
          onOpenMobileMenu={() => setMobileOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          alertCount={alertCount}
        />

        <main className="p-4 lg:p-6 flex flex-col gap-6">{children}</main>
      </div>
    </div>
  );
}
