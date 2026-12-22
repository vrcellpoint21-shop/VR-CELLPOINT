"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShieldCheck, Users } from "lucide-react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { AdminPageHeader } from "../../../shared/components/ui/AdminPageHeader";

interface RoleRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  adminCount: number;
  permissions: string[];
}

interface AdminUserRow {
  id: string;
  fullName: string;
  email: string;
  mobileNumber: string | null;
  roleId: string;
  roleName: string;
  roleSlug: string;
  isActive: boolean;
  lastLoginAt: string | null;
}

export function RolesView() {
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/roles")
      .then(
        (res) =>
          res.json() as Promise<{
            roles?: RoleRow[];
            adminUsers?: AdminUserRow[];
          }>
      )
      .then((json) => {
        if (!cancelled) {
          setRoles(json.roles ?? []);
          setAdminUsers(json.adminUsers ?? []);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const superAdmin = adminUsers[0];

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="Super Admin & Access Policy"
          subtitle="Only one Super Admin (Eeresh) has full administrative control over the application. Staff access is managed via Employee Management."
          backHref="/settings"
          backLabel="Back to Settings"
          actions={
            <Link
              href="/employees"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-on-primary hover:opacity-95"
            >
              <Users className="h-4 w-4" />
              Manage Employees
            </Link>
          }
        />

        {loading ? (
          <div className="rounded-xl border border-outline-variant bg-surface p-8 text-center text-sm text-on-surface-variant">
            Loading access policy...
          </div>
        ) : (
          <>
            <section className="rounded-xl border border-outline-variant bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-on-surface">
                        {superAdmin?.fullName ?? "Eeresh"}
                      </h2>
                      <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                        Super Admin (Sole Administrator)
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      {superAdmin?.email ?? "admin@VRShop1.com"}
                      {superAdmin?.lastLoginAt
                        ? ` · Last login: ${new Date(superAdmin.lastLoginAt).toLocaleString("en-IN")}`
                        : ""}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                  Active · Full Application Access
                </span>
              </div>
              <p className="mt-3 border-t border-outline-variant pt-3 text-xs text-on-surface-variant">
                Creating additional Admin or Super Admin accounts is disabled. To grant
                team members access to specific modules (orders, inventory, catalog, B2B
                review, etc.), create an account in{" "}
                <Link href="/employees" className="font-semibold text-primary hover:underline">
                  Employee Management
                </Link>
                .
              </p>
            </section>

            <section className="overflow-hidden rounded-xl border border-outline-variant bg-surface">
              <div className="border-b border-outline-variant bg-surface-container-low px-5 py-3">
                <h2 className="text-sm font-bold text-on-surface">
                  Permission Reference ({roles.length})
                </h2>
              </div>
              <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
                {roles.map((role) => (
                  <div
                    key={role.id}
                    className="rounded-xl border border-outline-variant bg-surface-container-low p-4"
                  >
                    <p className="text-sm font-bold text-on-surface">{role.name}</p>
                    <p className="mt-1 text-xs text-on-surface-variant">
                      {role.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {role.permissions.slice(0, 6).map((perm) => (
                        <span
                          key={perm}
                          className="rounded-md bg-surface px-2 py-0.5 text-[10px] font-medium text-on-surface-variant border border-outline-variant"
                        >
                          {perm}
                        </span>
                      ))}
                      {role.permissions.length > 6 ? (
                        <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                          +{role.permissions.length - 6} more
                        </span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </AdminShell>
  );
}
