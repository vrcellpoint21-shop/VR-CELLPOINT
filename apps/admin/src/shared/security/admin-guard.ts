import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import {
  ADMIN_SESSION_COOKIE,
  AdminSessionPayload,
  EMPLOYEE_SESSION_COOKIE,
  hasPermission,
  verifyAdminSessionToken,
  verifyEmployeeSessionToken,
} from "./auth-security";

export type AdminGuardResult =
  | { ok: true; session: AdminSessionPayload; actorType: "ADMIN" | "EMPLOYEE" }
  | { ok: false; response: NextResponse };

/**
 * Verifies either an Admin session OR an active Employee session with live DB permissions
 * on /api/admin/* routes.
 */
export async function requireAdminSession(
  requiredPermission?: string
): Promise<AdminGuardResult> {
  const cookieStore = await cookies();
  const adminToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

  if (adminToken) {
    const session = await verifyAdminSessionToken(adminToken);
    if (!session) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Invalid session" }, { status: 401 }),
      };
    }

    if (
      requiredPermission &&
      session.roleSlug !== "super_admin" &&
      !hasPermission(session.permissions, requiredPermission)
    ) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: `Missing permission: ${requiredPermission}` },
          { status: 403 }
        ),
      };
    }

    return { ok: true, session, actorType: "ADMIN" };
  }

  const empToken = cookieStore.get(EMPLOYEE_SESSION_COOKIE)?.value;
  if (!empToken) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const empSession = await verifyEmployeeSessionToken(empToken);
  if (!empSession) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid employee session" }, { status: 401 }),
    };
  }

  const employee = await prisma.employee.findUnique({
    where: { id: empSession.sub },
    select: { id: true, employeeId: true, fullName: true, isActive: true, permissions: true },
  });

  if (!employee || !employee.isActive) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Employee account is inactive or removed." },
        { status: 403 }
      ),
    };
  }

  const livePermissions = Array.isArray(employee.permissions)
    ? employee.permissions.filter((p): p is string => typeof p === "string")
    : [];

  if (requiredPermission && !hasPermission(livePermissions, requiredPermission)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Missing permission: ${requiredPermission}` },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    actorType: "EMPLOYEE",
    session: {
      sub: employee.id,
      email: employee.employeeId,
      fullName: employee.fullName,
      roleSlug: "employee",
      permissions: livePermissions,
    },
  };
}

/**
 * Strictly requires an Admin session (Employees are never allowed, even if permissions match).
 */
export async function requireStrictAdminSession(
  requiredPermission?: string
): Promise<AdminGuardResult> {
  const res = await requireAdminSession(requiredPermission);
  if (!res.ok) return res;
  if (res.actorType !== "ADMIN") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      ),
    };
  }
  return res;
}
