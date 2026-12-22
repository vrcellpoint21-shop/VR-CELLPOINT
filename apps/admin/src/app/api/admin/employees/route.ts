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

const createEmployeeSchema = z.object({
  employeeId: z
    .string()
    .trim()
    .min(3, "Employee ID must be at least 3 characters.")
    .max(32)
    .transform((v) => v.toUpperCase()),
  fullName: z.string().trim().min(2, "Employee name is required."),
  email: z.string().trim().email("Enter a valid email.").optional().or(z.literal("")),
  mobileNumber: z.string().trim().optional().or(z.literal("")),
  department: z.string().trim().optional().or(z.literal("")),
  designation: z.string().trim().optional().or(z.literal("")),
  password: z.string().min(6, "Password must be at least 6 characters."),
  permissions: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
});

function sanitizePermissions(perms: string[]): string[] {
  const allowed = new Set(ALL_EMPLOYEE_PERMISSION_CODES);
  return Array.from(new Set(perms.filter((p) => allowed.has(p))));
}

function suggestNextEmployeeId(existingIds: string[]): string {
  let maxNum = 1000;
  for (const id of existingIds) {
    const match = id.match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `EMP-${maxNum + 1}`;
}

export async function GET() {
  try {
    const guard = await requireStrictAdminSession();
    if (!guard.ok) return guard.response;

    const employees = await prisma.employee.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      employees: employees.map((e) => ({
        id: e.id,
        employeeId: e.employeeId,
        fullName: e.fullName,
        email: e.email,
        mobileNumber: e.mobileNumber,
        department: e.department,
        designation: e.designation,
        permissions: Array.isArray(e.permissions)
          ? e.permissions.filter((p): p is string => typeof p === "string")
          : [],
        isActive: e.isActive,
        visiblePassword: e.passwordEncrypted
          ? decryptEmployeePassword(e.passwordEncrypted)
          : null,
        lastLoginAt: e.lastLoginAt ? e.lastLoginAt.toISOString() : null,
        createdAt: e.createdAt.toISOString(),
      })),
      nextEmployeeId: suggestNextEmployeeId(employees.map((e) => e.employeeId)),
    });
  } catch (error) {
    console.error("Failed to fetch employees:", error);
    return NextResponse.json(
      { error: "Unable to load employees." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireStrictAdminSession();
    if (!guard.ok) return guard.response;

    const raw = await request.json();
    const parsed = createEmployeeSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid employee payload." },
        { status: 400 }
      );
    }

    const existing = await prisma.employee.findUnique({
      where: { employeeId: parsed.data.employeeId },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: `Employee ID ${parsed.data.employeeId} is already assigned.` },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const passwordEncrypted = encryptEmployeePassword(parsed.data.password);
    const created = await prisma.employee.create({
      data: {
        employeeId: parsed.data.employeeId,
        fullName: parsed.data.fullName,
        email: parsed.data.email || null,
        mobileNumber: parsed.data.mobileNumber || null,
        department: parsed.data.department || null,
        designation: parsed.data.designation || null,
        passwordHash,
        passwordEncrypted,
        permissions: sanitizePermissions(parsed.data.permissions),
        isActive: parsed.data.isActive,
      },
    });

    return NextResponse.json(
      {
        employee: {
          id: created.id,
          employeeId: created.employeeId,
          fullName: created.fullName,
          email: created.email,
          mobileNumber: created.mobileNumber,
          department: created.department,
          designation: created.designation,
          permissions: Array.isArray(created.permissions) ? created.permissions : [],
          isActive: created.isActive,
          visiblePassword: parsed.data.password,
          lastLoginAt: null,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to create employee:", error);
    return NextResponse.json(
      { error: "Unable to create employee account." },
      { status: 500 }
    );
  }
}
