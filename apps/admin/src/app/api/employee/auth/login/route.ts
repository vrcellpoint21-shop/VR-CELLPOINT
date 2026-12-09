import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import {
  EMPLOYEE_SESSION_COOKIE,
  signEmployeeSessionToken,
  verifyPassword,
} from "@/shared/security/auth-security";

const loginSchema = z.object({
  employeeId: z
    .string()
    .trim()
    .min(2, "Employee ID is required.")
    .transform((v) => v.toUpperCase()),
  password: z.string().min(1, "Password is required."),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid credentials." },
        { status: 400 }
      );
    }

    const employee = await prisma.employee.findUnique({
      where: { employeeId: parsed.data.employeeId },
    });

    if (!employee) {
      return NextResponse.json(
        { error: "Invalid Employee ID or password." },
        { status: 401 }
      );
    }

    if (!employee.isActive) {
      return NextResponse.json(
        { error: "Your employee account has been disabled by Admin." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, employee.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid Employee ID or password." },
        { status: 401 }
      );
    }

    const permissions = Array.isArray(employee.permissions)
      ? employee.permissions.filter((p): p is string => typeof p === "string")
      : [];

    await prisma.employee.update({
      where: { id: employee.id },
      data: { lastLoginAt: new Date() },
    });

    const token = await signEmployeeSessionToken({
      sub: employee.id,
      employeeId: employee.employeeId,
      fullName: employee.fullName,
      permissions,
    });

    const response = NextResponse.json({
      employee: {
        id: employee.id,
        employeeId: employee.employeeId,
        fullName: employee.fullName,
        department: employee.department,
        designation: employee.designation,
        permissions,
      },
    });

    response.cookies.set(EMPLOYEE_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch (error) {
    console.error("Employee login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now." },
      { status: 500 }
    );
  }
}
