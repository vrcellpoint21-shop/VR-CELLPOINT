import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { requireStrictAdminSession } from "@/shared/security/admin-guard";
import { hashPassword } from "@/shared/security/auth-security";
import {
  decryptEmployeePassword,
  encryptEmployeePassword,
} from "@/shared/security/employee-password";
import { ALL_EMPLOYEE_PERMISSION_CODES } from "@/shared/config/employee-permissions";

const updateEmployeeSchema = z.object({
  fullName: z.string().trim().min(2).optional(),
  email: z.string().trim().email().optional().or(z.literal("")).nullable(),
  mobileNumber: z.string().trim().optional().or(z.literal("")).nullable(),
  department: z.string().trim().optional().or(z.literal("")).nullable(),
  designation: z.string().trim().optional().or(z.literal("")).nullable(),
  password: z.string().min(6, "Password must be at least 6 characters.").optional(),
  permissions: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});

function sanitizePermissions(perms: string[]): string[] {
  const allowed = new Set(ALL_EMPLOYEE_PERMISSION_CODES);
  return Array.from(new Set(perms.filter((p) => allowed.has(p))));
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireStrictAdminSession();
    if (!guard.ok) return guard.response;

    const { id } = await params;
    const raw = await request.json();
    const parsed = updateEmployeeSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload." },
        { status: 400 }
      );
    }

    const existing = await prisma.employee.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Employee not found." }, { status: 404 });
    }

    const data: Record<string, unknown> = {};
    if (parsed.data.fullName !== undefined) data.fullName = parsed.data.fullName;
    if (parsed.data.email !== undefined) data.email = parsed.data.email || null;
    if (parsed.data.mobileNumber !== undefined)
      data.mobileNumber = parsed.data.mobileNumber || null;
    if (parsed.data.department !== undefined)
      data.department = parsed.data.department || null;
    if (parsed.data.designation !== undefined)
      data.designation = parsed.data.designation || null;
    if (parsed.data.isActive !== undefined) data.isActive = parsed.data.isActive;
    if (parsed.data.permissions !== undefined) {
      data.permissions = sanitizePermissions(parsed.data.permissions);
    }
    if (parsed.data.password) {
      data.passwordHash = await hashPassword(parsed.data.password);
      data.passwordEncrypted = encryptEmployeePassword(parsed.data.password);
    }

    const updated = await prisma.employee.update({
      where: { id },
      data,
    });

    return NextResponse.json({
      employee: {
        id: updated.id,
        employeeId: updated.employeeId,
        fullName: updated.fullName,
        email: updated.email,
        mobileNumber: updated.mobileNumber,
        department: updated.department,
        designation: updated.designation,
        permissions: Array.isArray(updated.permissions)
          ? updated.permissions.filter((p): p is string => typeof p === "string")
          : [],
        isActive: updated.isActive,
        visiblePassword: updated.passwordEncrypted
          ? decryptEmployeePassword(updated.passwordEncrypted)
          : null,
        lastLoginAt: updated.lastLoginAt ? updated.lastLoginAt.toISOString() : null,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("Failed to update employee:", error);
    return NextResponse.json(
      { error: "Unable to update employee." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireStrictAdminSession();
    if (!guard.ok) return guard.response;

    const { id } = await params;
    await prisma.employee.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to delete employee:", error);
    return NextResponse.json(
      { error: "Unable to delete employee." },
      { status: 500 }
    );
  }
}
