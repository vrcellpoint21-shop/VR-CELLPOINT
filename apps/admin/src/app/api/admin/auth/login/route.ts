import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import {
  ADMIN_SESSION_COOKIE,
  signAdminSessionToken,
  verifyPassword,
} from "@/shared/security/auth-security";
import { adminLoginSchema } from "@/shared/security/auth-validation";

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = adminLoginSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid credentials." },
        { status: 400 }
      );
    }

    const admin = await prisma.adminUser.findUnique({
      where: { email: parsed.data.email },
      include: {
        role: {
          include: {
            permissions: {
              include: { permission: { select: { code: true } } },
            },
          },
        },
      },
    });

    if (!admin || !admin.isActive || admin.role.slug !== "super_admin") {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const passwordOk = await verifyPassword(
      parsed.data.password,
      admin.passwordHash
    );
    if (!passwordOk) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const permissions = admin.role.permissions.map((rp) => rp.permission.code);
    const token = await signAdminSessionToken({
      sub: admin.id,
      email: admin.email,
      fullName: admin.fullName,
      roleSlug: admin.role.slug,
      permissions,
    });

    await Promise.all([
      prisma.adminUser.update({
        where: { id: admin.id },
        data: { lastLoginAt: new Date() },
      }),
      prisma.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: admin.id,
          action: "ADMIN_LOGIN",
          entityType: "AdminUser",
          entityId: admin.id,
        },
      }),
    ]);

    const response = NextResponse.json({
      admin: {
        id: admin.id,
        fullName: admin.fullName,
        email: admin.email,
        roleSlug: admin.role.slug,
        roleName: admin.role.name,
        permissions,
      },
    });

    response.cookies.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch (error) {
    console.error("Admin login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in to Admin Console." },
      { status: 500 }
    );
  }
}
