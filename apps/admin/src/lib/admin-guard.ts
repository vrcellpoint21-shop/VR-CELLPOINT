import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  AdminSessionPayload,
  hasPermission,
  verifyAdminSessionToken,
} from "./auth-security";

export type AdminGuardResult =
  | { ok: true; session: AdminSessionPayload }
  | { ok: false; response: NextResponse };

/**
 * Verifies the admin session cookie and optional RBAC permission on /api/admin/* routes.
 */
export async function requireAdminSession(
  requiredPermission?: string
): Promise<AdminGuardResult> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const session = await verifyAdminSessionToken(token);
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

  return { ok: true, session };
}
