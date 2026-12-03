"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "./AdminShell";

interface RoleRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  adminCount: number;
  permissions: string[];
}

export function RolesView() {
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/roles")
      .then((res) => res.json() as Promise<{ roles?: RoleRow[] }>)
      .then((json) => {
        if (!cancelled) setRoles(json.roles ?? []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
            Roles &amp; Permissions (RBAC)
          </h1>
          <p className="text-sm text-on-surface-variant">
            System roles and granular permissions enforced across VRCELL POINT Admin APIs.
          </p>
        </div>

        {loading ? (
          <div className="rounded-xl border border-outline-variant bg-surface p-8 text-center text-sm text-on-surface-variant">
            Loading roles...
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {roles.map((role) => (
              <div
                key={role.id}
                className="rounded-xl border border-outline-variant bg-surface p-5 shadow-sm flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-lg font-bold text-on-surface">
                      {role.name}
                    </h2>
                    <p className="font-mono text-xs text-primary">{role.slug}</p>
                  </div>
                  <span className="rounded-full bg-primary-container px-2.5 py-0.5 text-xs font-semibold text-on-primary-container">
                    {role.adminCount} admin(s)
                  </span>
                </div>
                {role.description ? (
                  <p className="text-xs text-on-surface-variant">
                    {role.description}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-1.5">
                  {role.permissions.map((perm) => (
                    <span
                      key={perm}
                      className="rounded-md border border-outline-variant bg-surface-container-low px-2 py-0.5 font-mono text-[11px] text-on-surface"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
