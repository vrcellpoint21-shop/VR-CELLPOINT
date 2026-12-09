import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import {
  ADMIN_SESSION_COOKIE,
  hashPassword,
  signAdminSessionToken,
  verifyAdminSessionToken,
  verifyPassword,
} from "@/shared/security/auth-security";

const updateProfileSchema = z.object({
  action: z.literal("update_profile").optional(),
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters."),
  email: z.string().trim().email("Enter a valid work email address."),
  mobileNumber: z
    .string()
    .trim()
    .max(20, "Phone number is too long.")
    .optional()
    .or(z.literal("")),
  avatarUrl: z.string().trim().optional().nullable(),
});

const changePasswordSchema = z.object({
  action: z.literal("change_password"),
  currentPassword: z.string().min(1, "Current password is required."),
  newPassword: z.string().min(6, "New password must be at least 6 characters."),
});

const toggle2FASchema = z.object({
  action: z.literal("toggle_2fa"),
  twoFactorEnabled: z.boolean(),
});

async function getAuthenticatedAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const session = await verifyAdminSessionToken(token);
  if (!session) {
    return { error: NextResponse.json({ error: "Invalid session" }, { status: 401 }) };
  }

  const admin = await prisma.adminUser.findUnique({
    where: { id: session.sub },
    include: {
      role: {
        include: {
          permissions: { include: { permission: { select: { code: true } } } },
        },
      },
    },
  });

  if (!admin || !admin.isActive) {
    return {
      error: NextResponse.json(
        { error: "Admin account not found or disabled." },
        { status: 401 }
      ),
    };
  }

  return { admin, session };
}

function serializeAdmin(admin: NonNullable<Awaited<ReturnType<typeof getAuthenticatedAdmin>>["admin"]>) {
  return {
    id: admin.id,
    fullName: admin.fullName,
    email: admin.email,
    mobileNumber: admin.mobileNumber ?? "",
    avatarUrl: admin.avatarUrl ?? "",
    twoFactorEnabled: admin.twoFactorEnabled,
    roleName: admin.role.name,
    roleSlug: admin.role.slug,
    lastLoginAt: admin.lastLoginAt ? admin.lastLoginAt.toISOString() : null,
    createdAt: admin.createdAt.toISOString(),
  };
}

export async function GET() {
  try {
    const auth = await getAuthenticatedAdmin();
    if ("error" in auth) return auth.error;

    return NextResponse.json({ admin: serializeAdmin(auth.admin) });
  } catch (error) {
    console.error("GET /api/admin/auth/me error:", error);
    return NextResponse.json(
      { error: "Unable to load admin profile." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await getAuthenticatedAdmin();
    if ("error" in auth) return auth.error;

    const raw = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!raw) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    if (raw.action === "change_password") {
      const parsed = changePasswordSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid password payload." },
          { status: 400 }
        );
      }

      const validCurrent = await verifyPassword(
        parsed.data.currentPassword,
        auth.admin.passwordHash
      );
      if (!validCurrent) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 400 }
        );
      }

      const passwordHash = await hashPassword(parsed.data.newPassword);
      await prisma.adminUser.update({
        where: { id: auth.admin.id },
        data: { passwordHash },
      });

      return NextResponse.json({
        ok: true,
        message: "Password updated successfully.",
      });
    }

    if (raw.action === "toggle_2fa") {
      const parsed = toggle2FASchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid 2FA toggle payload." },
          { status: 400 }
        );
      }

      const updated = await prisma.adminUser.update({
        where: { id: auth.admin.id },
        data: { twoFactorEnabled: parsed.data.twoFactorEnabled },
        include: {
          role: {
            include: {
              permissions: { include: { permission: { select: { code: true } } } },
            },
          },
        },
      });

      return NextResponse.json({
        ok: true,
        admin: serializeAdmin(updated),
        message: updated.twoFactorEnabled
          ? "Two-Factor Authentication enabled."
          : "Two-Factor Authentication disabled.",
      });
    }

    const parsed = updateProfileSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile data." },
        { status: 400 }
      );
    }

    const normalizedEmail = parsed.data.email.toLowerCase();
    if (normalizedEmail !== auth.admin.email.toLowerCase()) {
      const emailTaken = await prisma.adminUser.findFirst({
        where: { email: normalizedEmail, id: { not: auth.admin.id } },
        select: { id: true },
      });
      if (emailTaken) {
        return NextResponse.json(
          { error: "That email address is already used by another admin." },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.adminUser.update({
      where: { id: auth.admin.id },
      data: {
        fullName: parsed.data.fullName,
        email: normalizedEmail,
        mobileNumber: parsed.data.mobileNumber || null,
        avatarUrl:
          parsed.data.avatarUrl !== undefined
            ? parsed.data.avatarUrl || null
            : auth.admin.avatarUrl,
      },
      include: {
        role: {
          include: {
            permissions: { include: { permission: { select: { code: true } } } },
          },
        },
      },
    });

    // Re-sign session cookie with updated name & email so sessions stay in sync
    const permissions = updated.role.permissions.map((p) => p.permission.code);
    const refreshedToken = await signAdminSessionToken({
      sub: updated.id,
      email: updated.email,
      fullName: updated.fullName,
      roleSlug: updated.role.slug,
      permissions,
    });

    const response = NextResponse.json({
      ok: true,
      admin: serializeAdmin(updated),
      message: "Admin profile saved to database.",
    });

    response.cookies.set(ADMIN_SESSION_COOKIE, refreshedToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch (error) {
    console.error("PATCH /api/admin/auth/me error:", error);
    return NextResponse.json(
      { error: "Unable to update admin profile." },
      { status: 500 }
    );
  }
}
