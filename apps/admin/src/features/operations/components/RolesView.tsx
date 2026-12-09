"use client";

import { FormEvent, useEffect, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";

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
  const [showAddUser, setShowAddUser] = useState(false);
  const [confirmSuspendId, setConfirmSuspendId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const loadData = async () => {
    const res = await fetch("/api/admin/roles");
    const json = (await res.json()) as {
      roles?: RoleRow[];
      adminUsers?: AdminUserRow[];
    };
    const nextRoles = json.roles ?? [];
    setRoles(nextRoles);
    setAdminUsers(json.adminUsers ?? []);
    if (nextRoles[0] && !roleId) setRoleId(nextRoles[0].id);
  };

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
          const nextRoles = json.roles ?? [];
          setRoles(nextRoles);
          setAdminUsers(json.adminUsers ?? []);
          if (nextRoles[0]) setRoleId(nextRoles[0].id);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreateAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password, roleId }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error ?? "Unable to create admin user.",
        });
        return;
      }
      setFullName("");
      setEmail("");
      setPassword("");
      setShowAddUser(false);
      setFeedback({ type: "ok", text: "Admin user added and role assigned." });
      await loadData();
    } catch {
      setFeedback({ type: "err", text: "Network error creating admin user." });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateUser = async (
    id: string,
    patch: { roleId?: string; isActive?: boolean }
  ) => {
    setFeedback(null);
    const res = await fetch("/api/admin/roles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback({
        type: "err",
        text: json.error ?? "Unable to update admin user.",
      });
      return;
    }
    setFeedback({ type: "ok", text: "Admin access updated." });
    await loadData();
  };

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              User &amp; Access Management (RBAC)
            </h1>
            <p className="text-sm text-on-surface-variant">
              Manage admin team accounts, role assignments, and granular RBAC permissions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddUser((p) => !p)}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary"
          >
            {showAddUser ? "Close Form" : "+ Add Admin User"}
          </button>
        </div>

        {feedback && (
          <div
            className={`rounded-lg border px-4 py-3 text-xs font-medium ${
              feedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {showAddUser && (
          <form
            onSubmit={handleCreateAdmin}
            className="grid gap-4 rounded-xl border border-outline-variant bg-surface p-5 sm:grid-cols-4"
          >
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full Name"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
            />
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Admin Email"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
            />
            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Temp Password (min 6)"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
            />
            <div className="flex gap-2">
              <select
                value={roleId}
                onChange={(e) => setRoleId(e.target.value)}
                className="flex-1 rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary"
              >
                {saving ? "Saving..." : "Create"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="rounded-xl border border-outline-variant bg-surface p-8 text-center text-sm text-on-surface-variant">
            Loading roles and team members...
          </div>
        ) : (
          <>
            <section className="overflow-hidden rounded-xl border border-outline-variant bg-surface shadow-sm">
              <div className="border-b border-outline-variant bg-surface-container-low px-5 py-3">
                <h2 className="text-sm font-bold text-on-surface">
                  Admin Team ({adminUsers.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-outline-variant bg-surface-container-low/60 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                    <tr>
                      <th className="px-5 py-3">Admin User</th>
                      <th className="px-5 py-3">Assigned Role</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Last Login</th>
                      <th className="px-5 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {adminUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-surface-container-low/40">
                        <td className="px-5 py-3">
                          <p className="font-semibold text-on-surface">
                            {user.fullName}
                          </p>
                          <p className="text-[11px] text-on-surface-variant">
                            {user.email}
                          </p>
                        </td>
                        <td className="px-5 py-3">
                          <select
                            aria-label={`Role for ${user.fullName}`}
                            value={user.roleId}
                            onChange={(e) =>
                              handleUpdateUser(user.id, {
                                roleId: e.target.value,
                              })
                            }
                            className="rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1.5 text-xs font-medium text-on-surface"
                          >
                            {roles.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              user.isActive
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {user.isActive ? "Active" : "Suspended"}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-on-surface-variant">
                          {user.lastLoginAt
                            ? new Date(user.lastLoginAt).toLocaleString("en-IN", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              })
                            : "Never"}
                        </td>
                        <td className="px-5 py-3">
                          {confirmSuspendId === user.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setConfirmSuspendId(null)}
                                className="rounded-lg border border-outline-variant px-2 py-1 text-[11px] font-semibold"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmSuspendId(null);
                                  void handleUpdateUser(user.id, {
                                    isActive: false,
                                  });
                                }}
                                className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                              >
                                Confirm
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (user.isActive) {
                                  setConfirmSuspendId(user.id);
                                } else {
                                  void handleUpdateUser(user.id, {
                                    isActive: true,
                                  });
                                }
                              }}
                              className="rounded-lg border border-outline-variant px-3 py-1 text-[11px] font-semibold text-on-surface hover:border-primary"
                            >
                              {user.isActive ? "Suspend" : "Activate"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {roles.map((role) => (
                <div
                  key={role.id}
                  className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-lg font-bold text-on-surface">
                        {role.name}
                      </h2>
                      <p className="text-xs text-on-surface-variant">
                        {role.description ?? role.slug}
                      </p>
                    </div>
                    <span className="rounded-full bg-primary-container px-2.5 py-1 text-xs font-semibold text-on-primary-container">
                      {role.adminCount} users
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {role.permissions.map((perm) => (
                      <span
                        key={perm}
                        className="rounded-md bg-surface-container-low px-2 py-0.5 font-mono text-[11px] text-on-surface-variant"
                      >
                        {perm}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
