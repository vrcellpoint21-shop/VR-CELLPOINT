import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireStrictAdminSession } from "@/shared/security/admin-guard";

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
        where: { role: { slug: "super_admin" } },
        include: {
          role: { select: { id: true, name: true, slug: true } },
        },
        orderBy: { createdAt: "asc" },
        take: 1,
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

export async function POST() {
  return NextResponse.json(
    {
      error:
        "Creating additional Admin or Super Admin accounts is disabled. Only the Super Admin (Eeresh) has admin access. Use Employee Management for staff accounts.",
    },
    { status: 403 }
  );
}

export async function PATCH() {
  return NextResponse.json(
    {
      error:
        "Admin account creation and role modification are disabled. Only the Super Admin (Eeresh) has admin access.",
    },
    { status: 403 }
  );
}
