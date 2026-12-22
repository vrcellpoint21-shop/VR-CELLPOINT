"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  Shield,
  Trash2,
  UserCog,
  X,
} from "lucide-react";
import { AdminShell } from "@/shared/components/layout/AdminShell";
import { ActionInfoMenu } from "@/shared/components/ui/ActionInfoMenu";
import {
  ALL_EMPLOYEE_PERMISSION_CODES,
  EMPLOYEE_PERMISSION_MODULES,
  EMPLOYEE_ROLE_PRESETS,
  READ_ONLY_EMPLOYEE_PERMISSION_CODES,
} from "@/shared/config/employee-permissions";

interface EmployeeRow {
  id: string;
  employeeId: string;
  fullName: string;
  email: string | null;
  mobileNumber: string | null;
  department: string | null;
  designation: string | null;
  permissions: string[];
  isActive: boolean;
  visiblePassword?: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

function ToggleSwitch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
        checked ? "bg-primary" : "bg-slate-300"
      } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export function EmployeesView() {
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [nextEmployeeId, setNextEmployeeId] = useState("EMP-1001");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Create form state
  const [showCreate, setShowCreate] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [department, setDepartment] = useState("");
  const [designation, setDesignation] = useState("");
  const [password, setPassword] = useState("");
  const [createPermissions, setCreatePermissions] = useState<string[]>([
    "dashboard.read",
    "orders.read",
  ]);

  // Edit employee / permissions / password modal
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeRow | null>(null);
  const [editFullName, setEditFullName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editMobileNumber, setEditMobileNumber] = useState("");
  const [editDepartment, setEditDepartment] = useState("");
  const [editDesignation, setEditDesignation] = useState("");
  const [editIsActive, setEditIsActive] = useState(true);
  const [editPermissions, setEditPermissions] = useState<string[]>([]);
  const [newPassword, setNewPassword] = useState("");
  const [maskedPasswords, setMaskedPasswords] = useState<Record<string, boolean>>({});

  const loadEmployees = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/employees");
      const json = (await res.json()) as {
        employees?: EmployeeRow[];
        nextEmployeeId?: string;
        error?: string;
      };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Unable to load employees." });
        return;
      }
      const list = json.employees ?? [];
      setEmployees(list);
      if (list.length === 0) {
        setShowCreate(true);
      }
      if (json.nextEmployeeId) {
        setNextEmployeeId(json.nextEmployeeId);
        setEmployeeId(json.nextEmployeeId);
      }
    } catch {
      setFeedback({ type: "err", text: "Network error loading employees." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/employees")
      .then(async (res) => {
        const json = (await res.json()) as {
          employees?: EmployeeRow[];
          nextEmployeeId?: string;
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok) {
          setFeedback({
            type: "err",
            text: json.error ?? "Unable to load employees.",
          });
          return;
        }
        const list = json.employees ?? [];
        setEmployees(list);
        if (list.length === 0) {
          setShowCreate(true);
        }
        if (json.nextEmployeeId) {
          setNextEmployeeId(json.nextEmployeeId);
          setEmployeeId(json.nextEmployeeId);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFeedback({ type: "err", text: "Network error loading employees." });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const togglePermissionInList = (
    list: string[],
    setList: (next: string[]) => void,
    code: string
  ) => {
    setList(list.includes(code) ? list.filter((p) => p !== code) : [...list, code]);
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId,
          fullName,
          email,
          mobileNumber,
          department,
          designation,
          password,
          permissions: createPermissions,
          isActive: true,
        }),
      });
      const json = (await res.json()) as { error?: string; employee?: EmployeeRow };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Failed to create employee." });
        return;
      }
      setFeedback({
        type: "ok",
        text: `Employee ${json.employee?.employeeId ?? employeeId} created. They can log in at /employee/login.`,
      });
      setShowCreate(false);
      setFullName("");
      setEmail("");
      setMobileNumber("");
      setDepartment("");
      setDesignation("");
      setPassword("");
      await loadEmployees();
    } catch {
      setFeedback({ type: "err", text: "Network error creating employee." });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (emp: EmployeeRow) => {
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/employees/${emp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !emp.isActive }),
      });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        setFeedback({ type: "err", text: json.error ?? "Failed to update status." });
        return;
      }
      setEmployees((prev) =>
        prev.map((row) =>
          row.id === emp.id ? { ...row, isActive: !emp.isActive } : row
        )
      );
      setFeedback({
        type: "ok",
        text: `${emp.employeeId} ${!emp.isActive ? "enabled" : "disabled"}.`,
      });
    } catch {
      setFeedback({ type: "err", text: "Network error updating employee." });
    }
  };

  const openPermissionDrawer = (emp: EmployeeRow) => {
    setSelectedEmployee(emp);
    setEditFullName(emp.fullName);
    setEditEmail(emp.email ?? "");
    setEditMobileNumber(emp.mobileNumber ?? "");
    setEditDepartment(emp.department ?? "");
    setEditDesignation(emp.designation ?? "");
    setEditIsActive(emp.isActive);
    setEditPermissions(emp.permissions);
    setNewPassword("");
  };

  const handleSaveEmployeeChanges = async () => {
    if (!selectedEmployee) return;
    if (editFullName.trim().length < 2) {
      setFeedback({ type: "err", text: "Employee full name must be at least 2 characters." });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/employees/${selectedEmployee.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: editFullName.trim(),
          email: editEmail.trim() || null,
          mobileNumber: editMobileNumber.trim() || null,
          department: editDepartment.trim() || null,
          designation: editDesignation.trim() || null,
          isActive: editIsActive,
          permissions: editPermissions,
          ...(newPassword.trim().length >= 6 ? { password: newPassword.trim() } : {}),
        }),
      });
      const json = (await res.json()) as { error?: string; employee?: EmployeeRow };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Failed to update employee." });
        return;
      }
      if (json.employee) {
        setEmployees((prev) =>
          prev.map((row) => (row.id === json.employee!.id ? json.employee! : row))
        );
      }
      setSelectedEmployee(null);
      setFeedback({
        type: "ok",
        text: `Employee ${selectedEmployee.employeeId} updated.`,
      });
    } catch {
      setFeedback({ type: "err", text: "Network error updating employee." });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEmployee = async (emp: EmployeeRow) => {
    if (!window.confirm(`Delete employee ${emp.fullName} (${emp.employeeId})?`)) return;
    try {
      const res = await fetch(`/api/admin/employees/${emp.id}`, { method: "DELETE" });
      if (res.ok) {
        setEmployees((prev) => prev.filter((row) => row.id !== emp.id));
        setFeedback({ type: "ok", text: `Deleted ${emp.employeeId}.` });
      }
    } catch {
      setFeedback({ type: "err", text: "Unable to delete employee." });
    }
  };

  const copyPortalUrl = () => {
    const url = `${window.location.origin}/employee/login`;
    void navigator.clipboard?.writeText(url);
    setFeedback({ type: "ok", text: `Copied Employee Portal URL: ${url}` });
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-on-surface">Employee Management</h1>
          <p className="text-sm text-on-surface-variant">
            Create employee accounts with unique Employee IDs, passwords, and granular
            toggle-based permissions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copyPortalUrl}
            className="inline-flex items-center gap-2 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-xs font-semibold text-on-surface hover:border-primary"
          >
            <Copy className="h-3.5 w-3.5 text-primary" />
            Employee Login: /employee/login
          </button>
          <button
            type="button"
            onClick={() => {
              setEmployeeId(nextEmployeeId);
              setShowCreate((v) => !v);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:opacity-95"
          >
            <Plus className="h-4 w-4" />
            {showCreate ? "Close Form" : "Create Employee"}
          </button>
        </div>
      </div>

      {feedback ? (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {/* Create Employee Form */}
      {showCreate ? (
        <form
          onSubmit={handleCreateEmployee}
          className="rounded-xl border border-outline-variant bg-surface p-5 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-outline-variant pb-3">
            <div className="flex items-center gap-2">
              <UserCog className="h-5 w-5 text-primary" />
              <h2 className="text-sm font-bold text-on-surface">
                New Employee Account &amp; Permissions
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="text-on-surface-variant hover:text-on-surface"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-on-surface">
                Employee ID *
              </label>
              <input
                required
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value.toUpperCase())}
                placeholder="EMP-1001"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-xs text-on-surface outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-on-surface">
                Full Name *
              </label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Employee full name"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-on-surface">
                Login Password *
              </label>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-on-surface">
                Department
              </label>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Warehouse, B2B Verification"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-on-surface">
                Designation
              </label>
              <input
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. Dispatch Executive"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-on-surface">
                Mobile / Email (optional)
              </label>
              <input
                value={mobileNumber || email}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v.includes("@")) {
                    setEmail(v);
                    setMobileNumber("");
                  } else {
                    setMobileNumber(v);
                    setEmail("");
                  }
                }}
                placeholder="Phone or email"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-on-surface">
                Role-Based Permissions ({createPermissions.length} enabled)
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Apply role preset"
                  defaultValue=""
                  onChange={(e) => {
                    const preset = EMPLOYEE_ROLE_PRESETS.find((r) => r.key === e.target.value);
                    if (preset) {
                      setCreatePermissions(preset.permissions);
                      if (!designation.trim()) setDesignation(preset.label);
                    }
                  }}
                  className="rounded-md border border-outline-variant bg-surface px-2.5 py-1 text-[11px] font-semibold text-on-surface"
                >
                  <option value="">Apply Role Preset...</option>
                  {EMPLOYEE_ROLE_PRESETS.map((preset) => (
                    <option key={preset.key} value={preset.key}>
                      {preset.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setCreatePermissions(ALL_EMPLOYEE_PERMISSION_CODES)}
                  className="rounded-md border border-outline-variant px-2.5 py-1 text-[11px] font-semibold text-on-surface hover:border-primary"
                >
                  Enable All
                </button>
                <button
                  type="button"
                  onClick={() => setCreatePermissions(READ_ONLY_EMPLOYEE_PERMISSION_CODES)}
                  className="rounded-md border border-outline-variant px-2.5 py-1 text-[11px] font-semibold text-on-surface hover:border-primary"
                >
                  Read-Only
                </button>
                <button
                  type="button"
                  onClick={() => setCreatePermissions([])}
                  className="rounded-md border border-outline-variant px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:border-rose-400"
                >
                  Clear All
                </button>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {EMPLOYEE_PERMISSION_MODULES.map((mod) => (
                <div
                  key={mod.key}
                  className="rounded-xl border border-outline-variant bg-surface-container-low p-3 space-y-2"
                >
                  <div>
                    <p className="text-xs font-bold text-on-surface">{mod.title}</p>
                    <p className="text-[11px] text-on-surface-variant">{mod.description}</p>
                  </div>
                  <div className="space-y-2 pt-1 border-t border-outline-variant/60">
                    {mod.actions.map((act) => (
                      <div
                        key={act.code}
                        className="flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-on-surface truncate">
                            {act.label}
                          </p>
                        </div>
                        <ToggleSwitch
                          checked={createPermissions.includes(act.code)}
                          onChange={() =>
                            togglePermissionInList(
                              createPermissions,
                              setCreatePermissions,
                              act.code
                            )
                          }
                          label={`${mod.title} - ${act.label}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-lg border border-outline-variant px-4 py-2 text-xs font-semibold text-on-surface"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-primary px-5 py-2 text-xs font-semibold text-on-primary disabled:opacity-60"
            >
              {saving ? "Creating..." : "Create Employee Account"}
            </button>
          </div>
        </form>
      ) : null}

      {/* Employees Table */}
      <div className="rounded-xl border border-outline-variant bg-surface overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-xs text-on-surface-variant">
            Loading employees...
          </p>
        ) : employees.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <UserCog className="mx-auto h-8 w-8 text-on-surface-variant" />
            <p className="text-sm font-bold text-on-surface">No employee accounts yet</p>
            <p className="text-xs text-on-surface-variant">
              Create your first employee account above to grant controlled access via{" "}
              <span className="font-mono font-semibold">/employee/login</span>.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-outline-variant bg-surface-container-low text-[11px] uppercase text-on-surface-variant">
                <tr>
                  <th className="px-4 py-3 font-semibold">Employee ID</th>
                  <th className="px-4 py-3 font-semibold">Name &amp; Role</th>
                  <th className="px-4 py-3 font-semibold">Password</th>
                  <th className="px-4 py-3 font-semibold">Authorized Permissions</th>
                  <th className="px-4 py-3 font-semibold">Account Active</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-surface-container-low/50">
                    <td className="px-4 py-3 font-mono font-bold text-primary whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <span>{emp.employeeId}</span>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(emp.employeeId);
                            setFeedback({
                              type: "ok",
                              text: `Copied Employee ID ${emp.employeeId}.`,
                            });
                          }}
                          className="text-on-surface-variant hover:text-primary"
                          title="Copy Employee ID"
                          aria-label="Copy Employee ID"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-on-surface">{emp.fullName}</p>
                      <p className="text-[11px] text-on-surface-variant">
                        {[emp.designation, emp.department].filter(Boolean).join(" • ") ||
                          "Staff Member"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {emp.visiblePassword ? (
                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1">
                          <span className="font-mono text-[11px] font-semibold text-on-surface">
                            {maskedPasswords[emp.id]
                              ? "••••••••"
                              : emp.visiblePassword}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setMaskedPasswords((prev) => ({
                                ...prev,
                                [emp.id]: !prev[emp.id],
                              }))
                            }
                            className="text-on-surface-variant hover:text-primary"
                            title={
                              maskedPasswords[emp.id]
                                ? "Show password"
                                : "Hide password"
                            }
                            aria-label="Toggle password visibility"
                          >
                            {maskedPasswords[emp.id] ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard?.writeText(
                                emp.visiblePassword ?? ""
                              );
                              setFeedback({
                                type: "ok",
                                text: `Copied password for ${emp.employeeId}.`,
                              });
                            }}
                            className="text-on-surface-variant hover:text-primary"
                            title="Copy password"
                            aria-label="Copy password"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openPermissionDrawer(emp)}
                          className="text-[11px] font-semibold text-primary hover:underline"
                        >
                          Set password to view
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary-container px-2.5 py-0.5 text-[11px] font-bold text-on-primary-container">
                        <CheckCircle2 className="h-3 w-3" />
                        {emp.permissions.length} / {ALL_EMPLOYEE_PERMISSION_CODES.length}{" "}
                        enabled
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <ToggleSwitch
                        checked={emp.isActive}
                        onChange={() => void handleToggleActive(emp)}
                        label={`Toggle active status for ${emp.employeeId}`}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <ActionInfoMenu
                        label={`Actions for ${emp.fullName}`}
                        items={[
                          {
                            label: "Edit & Permissions",
                            tone: "primary",
                            onClick: () => openPermissionDrawer(emp),
                          },
                          {
                            label: emp.isActive ? "Deactivate" : "Activate",
                            onClick: () => void handleToggleActive(emp),
                          },
                          {
                            label: "Delete",
                            tone: "danger",
                            dividerBefore: true,
                            onClick: () => void handleDeleteEmployee(emp),
                          },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Live Permission Toggle Modal */}
      {selectedEmployee ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-outline-variant bg-surface shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-on-surface">
                  {selectedEmployee.fullName} ({selectedEmployee.employeeId})
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Toggle individual module &amp; activity permissions. Changes enforce
                  immediately on backend &amp; Employee Panel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEmployee(null)}
                className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container-low"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-5">
              {/* Employee Login Credentials Card */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3">
                <div className="flex flex-wrap items-center gap-5 text-xs">
                  <div>
                    <span className="text-[11px] font-medium text-on-surface-variant block">
                      Employee ID
                    </span>
                    <span className="font-mono font-bold text-primary">
                      {selectedEmployee.employeeId}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] font-medium text-on-surface-variant block">
                      Password
                    </span>
                    <span className="font-mono font-bold text-on-surface">
                      {selectedEmployee.visiblePassword ?? "Not set yet — enter a new password below"}
                    </span>
                  </div>
                </div>
                {selectedEmployee.visiblePassword ? (
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(
                        `Employee ID: ${selectedEmployee.employeeId}\nPassword: ${selectedEmployee.visiblePassword}`
                      );
                      setFeedback({
                        type: "ok",
                        text: `Copied credentials for ${selectedEmployee.employeeId}.`,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-surface px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy Credentials
                  </button>
                ) : null}
              </div>

              {/* Edit Employee Details */}
              <div className="grid gap-3 rounded-xl border border-outline-variant bg-surface-container-low p-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-on-surface">
                    Full Name *
                  </label>
                  <input
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    placeholder="Employee full name"
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-on-surface">
                    Mobile Number
                  </label>
                  <input
                    value={editMobileNumber}
                    onChange={(e) => setEditMobileNumber(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-on-surface">
                    Email
                  </label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    placeholder="employee@vrmall.in"
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-on-surface">
                    Department
                  </label>
                  <input
                    value={editDepartment}
                    onChange={(e) => setEditDepartment(e.target.value)}
                    placeholder="Department"
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-on-surface">
                    Designation / Role
                  </label>
                  <input
                    value={editDesignation}
                    onChange={(e) => setEditDesignation(e.target.value)}
                    placeholder="Designation"
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
                  />
                </div>
                <div className="flex items-end justify-between rounded-lg border border-outline-variant bg-surface px-3 py-2">
                  <div>
                    <p className="text-xs font-semibold text-on-surface">Account Active</p>
                    <p className="text-[10px] text-on-surface-variant">
                      {editIsActive ? "Can sign in" : "Deactivated"}
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={editIsActive}
                    onChange={setEditIsActive}
                    label="Employee active status"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-on-surface">
                  {editPermissions.length} of {ALL_EMPLOYEE_PERMISSION_CODES.length}{" "}
                  activities authorized
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Apply role preset to employee"
                    defaultValue=""
                    onChange={(e) => {
                      const preset = EMPLOYEE_ROLE_PRESETS.find((r) => r.key === e.target.value);
                      if (preset) {
                        setEditPermissions(preset.permissions);
                        setEditDesignation(preset.label);
                      }
                    }}
                    className="rounded-md border border-outline-variant bg-surface px-2.5 py-1 text-[11px] font-semibold text-on-surface"
                  >
                    <option value="">Apply Role Preset...</option>
                    {EMPLOYEE_ROLE_PRESETS.map((preset) => (
                      <option key={preset.key} value={preset.key}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setEditPermissions(ALL_EMPLOYEE_PERMISSION_CODES)}
                    className="rounded-md border border-outline-variant px-2.5 py-1 text-[11px] font-semibold text-on-surface hover:border-primary"
                  >
                    Enable All
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditPermissions(READ_ONLY_EMPLOYEE_PERMISSION_CODES)}
                    className="rounded-md border border-outline-variant px-2.5 py-1 text-[11px] font-semibold text-on-surface hover:border-primary"
                  >
                    Read-Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditPermissions([])}
                    className="rounded-md border border-outline-variant px-2.5 py-1 text-[11px] font-semibold text-rose-600"
                  >
                    Revoke All
                  </button>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {EMPLOYEE_PERMISSION_MODULES.map((mod) => (
                  <div
                    key={mod.key}
                    className="rounded-xl border border-outline-variant bg-surface-container-low p-3 space-y-2"
                  >
                    <div>
                      <p className="text-xs font-bold text-on-surface">{mod.title}</p>
                      <p className="text-[11px] text-on-surface-variant">{mod.description}</p>
                    </div>
                    <div className="space-y-2 pt-1 border-t border-outline-variant/60">
                      {mod.actions.map((act) => (
                        <div
                          key={act.code}
                          className="flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-on-surface truncate">
                              {act.label}
                            </p>
                            <p className="text-[10px] text-on-surface-variant truncate">
                              {act.description}
                            </p>
                          </div>
                          <ToggleSwitch
                            checked={editPermissions.includes(act.code)}
                            onChange={() =>
                              togglePermissionInList(
                                editPermissions,
                                setEditPermissions,
                                act.code
                              )
                            }
                            label={`${mod.title} - ${act.label}`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-outline-variant bg-surface-container-low p-4">
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-on-surface">
                  <KeyRound className="h-3.5 w-3.5 text-primary" />
                  Reset Employee Password (Optional)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Leave blank to keep existing password (min 6 chars)"
                  className="w-full max-w-sm rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-outline-variant px-5 py-3">
              <button
                type="button"
                onClick={() => setSelectedEmployee(null)}
                className="rounded-lg border border-outline-variant px-4 py-2 text-xs font-semibold text-on-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveEmployeeChanges()}
                className="rounded-lg bg-primary px-5 py-2 text-xs font-semibold text-on-primary disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Employee"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
