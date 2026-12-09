import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { requireStrictAdminSession } from "@/shared/security/admin-guard";
import { hashPassword } from "@/shared/security/auth-security";

const createAdminSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required."),
  email: z.string().trim().email("Valid email is required."),
  mobileNumber: z.string().trim().optional(),
  password: z.string().min(6, "Password must be at least 6 characters."),
  roleId: z.string().trim().min(1, "Role is required."),
});

const updateAdminSchema = z.object({
  id: z.string().trim().min(1),
  roleId: z.string().trim().min(1).optional(),
  isActive: z.boolean().optional(),
  fullName: z.string().trim().min(2).optional(),
});

export async function GET() {
  try {
    const guard = await requireStrictAdminSession();
    if (!guard.ok) return guard.response;

    const [roles, adminUsers] = await Promise.all([
      prisma.role.findMany({
        include: {
          permissions: {
            include: { permission: { select: { code: true, module: true } } },
          },
          _count: { select: { adminUsers: true } },
        },
        orderBy: { name: "asc" },
      }),
      prisma.adminUser.findMany({
        include: {
          role: { select: { id: true, name: true, slug: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({
      roles: roles.map((r) => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        description: r.description,
        adminCount: r._count.adminUsers,
        permissions: r.permissions.map((p) => p.permission.code),
      })),
      adminUsers: adminUsers.map((u) => ({
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        mobileNumber: u.mobileNumber,
        roleId: u.roleId,
        roleName: u.role.name,
        roleSlug: u.role.slug,
        isActive: u.isActive,
        lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
      })),
    });
  } catch (error) {
    console.error("Failed to fetch roles:", error);
    return NextResponse.json(
      { error: "Unable to load roles." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireStrictAdminSession("settings.write");
    if (!guard.ok) return guard.response;

    const raw = await request.json();
    const parsed = createAdminSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid admin user data." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.adminUser.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An admin user with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.adminUser.create({
        data: {
          fullName: parsed.data.fullName,
          email,
          mobileNumber: parsed.data.mobileNumber || null,
          passwordHash,
          roleId: parsed.data.roleId,
        },
        include: { role: { select: { id: true, name: true, slug: true } } },
      });

      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: guard.session.sub,
          action: "ADMIN_USER_CREATED",
          entityType: "AdminUser",
          entityId: user.id,
        },
      });

      return user;
    });

    return NextResponse.json(
      {
        adminUser: {
          id: created.id,
          fullName: created.fullName,
          email: created.email,
          mobileNumber: created.mobileNumber,
          roleId: created.roleId,
          roleName: created.role.name,
          roleSlug: created.role.slug,
          isActive: created.isActive,
          lastLoginAt: null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to create admin user:", error);
    return NextResponse.json(
      { error: "Unable to create admin user." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const guard = await requireStrictAdminSession("settings.write");
    if (!guard.ok) return guard.response;

    const raw = await request.json();
    const parsed = updateAdminSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.adminUser.update({
        where: { id: parsed.data.id },
        data: {
          ...(parsed.data.roleId ? { roleId: parsed.data.roleId } : {}),
          ...(typeof parsed.data.isActive === "boolean"
            ? { isActive: parsed.data.isActive }
            : {}),
          ...(parsed.data.fullName ? { fullName: parsed.data.fullName } : {}),
        },
        include: { role: { select: { id: true, name: true, slug: true } } },
      });

      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: guard.session.sub,
          action: "ADMIN_USER_UPDATED",
          entityType: "AdminUser",
          entityId: user.id,
        },
      });

      return user;
    });

    return NextResponse.json({
      adminUser: {
        id: updated.id,
        fullName: updated.fullName,
        email: updated.email,
        mobileNumber: updated.mobileNumber,
        roleId: updated.roleId,
        roleName: updated.role.name,
        roleSlug: updated.role.slug,
        isActive: updated.isActive,
        lastLoginAt: updated.lastLoginAt
          ? updated.lastLoginAt.toISOString()
          : null,
      },
    });
  } catch (error) {
    console.error("Failed to update admin user:", error);
    return NextResponse.json(
      { error: "Unable to update admin user." },
      { status: 500 }
    );
  }
}
