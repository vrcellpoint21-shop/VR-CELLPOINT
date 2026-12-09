import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import {
  EMPLOYEE_SESSION_COOKIE,
  verifyEmployeeSessionToken,
} from "@/shared/security/auth-security";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(EMPLOYEE_SESSION_COOKIE)?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const session = await verifyEmployeeSessionToken(token);
    if (!session) {
      return NextResponse.json({ error: "Invalid session" }, { status: 401 });
    }

    const employee = await prisma.employee.findUnique({
      where: { id: session.sub },
      select: {
        id: true,
        employeeId: true,
        fullName: true,
        email: true,
        mobileNumber: true,
        department: true,
        designation: true,
        permissions: true,
        isActive: true,
        lastLoginAt: true,
      },
    });

    if (!employee || !employee.isActive) {
      return NextResponse.json(
        { error: "Employee account is inactive." },
        { status: 403 }
      );
    }

    const permissions = Array.isArray(employee.permissions)
      ? employee.permissions.filter((p): p is string => typeof p === "string")
      : [];

    return NextResponse.json({
      employee: {
        id: employee.id,
        employeeId: employee.employeeId,
        fullName: employee.fullName,
        email: employee.email,
        mobileNumber: employee.mobileNumber,
        department: employee.department,
        designation: employee.designation,
        permissions,
        lastLoginAt: employee.lastLoginAt ? employee.lastLoginAt.toISOString() : null,
      },
    });
  } catch (error) {
    console.error("Employee /me error:", error);
    return NextResponse.json(
      { error: "Unable to verify employee session." },
      { status: 500 }
    );
  }
}
