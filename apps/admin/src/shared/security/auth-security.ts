import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import type { CustomerType } from "@prisma/client";

export const ADMIN_SESSION_COOKIE = "vrcell_admin_session";
export const EMPLOYEE_SESSION_COOKIE = "vrcell_employee_session";
const BCRYPT_ROUNDS = 10;

export interface CustomerTokenPayload {
  sub: string;
  email: string;
  customerType: CustomerType;
  tokenType: "access" | "refresh";
}

export interface AdminSessionPayload {
  sub: string;
  email: string;
  fullName: string;
  roleSlug: string;
  permissions: string[];
}

export interface EmployeeSessionPayload {
  sub: string;
  employeeId: string;
  fullName: string;
  permissions: string[];
}

function getSecretKey(envName: string, devFallback: string): Uint8Array {
  const value = process.env[envName];
  if (value && value.length >= 16) {
    return new TextEncoder().encode(value);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(`${envName} must be configured in production.`);
  }
  return new TextEncoder().encode(devFallback);
}

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}

export async function signCustomerAccessToken(
  payload: Omit<CustomerTokenPayload, "tokenType">
): Promise<string> {
  const key = getSecretKey(
    "JWT_ACCESS_SECRET",
    "dev-only-vrcell-access-secret-32chars"
  );
  return new SignJWT({
    email: payload.email,
    customerType: payload.customerType,
    tokenType: "access",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(key);
}

export async function signCustomerRefreshToken(
  payload: Omit<CustomerTokenPayload, "tokenType">
): Promise<string> {
  const key = getSecretKey(
    "JWT_REFRESH_SECRET",
    "dev-only-vrcell-refresh-secret-32chars"
  );
  return new SignJWT({
    email: payload.email,
    customerType: payload.customerType,
    tokenType: "refresh",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(key);
}

export async function verifyCustomerToken(
  token: string,
  expectedType: "access" | "refresh"
): Promise<CustomerTokenPayload | null> {
  try {
    const key = getSecretKey(
      expectedType === "access" ? "JWT_ACCESS_SECRET" : "JWT_REFRESH_SECRET",
      expectedType === "access"
        ? "dev-only-vrcell-access-secret-32chars"
        : "dev-only-vrcell-refresh-secret-32chars"
    );
    const { payload } = await jwtVerify(token, key);
    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.customerType !== "string" ||
      payload.tokenType !== expectedType
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      customerType: payload.customerType as CustomerType,
      tokenType: expectedType,
    };
  } catch {
    return null;
  }
}

export async function signAdminSessionToken(
  session: AdminSessionPayload
): Promise<string> {
  const key = getSecretKey(
    "ADMIN_SESSION_SECRET",
    "dev-only-vrcell-admin-session-32chars"
  );
  return new SignJWT({
    email: session.email,
    fullName: session.fullName,
    roleSlug: session.roleSlug,
    permissions: session.permissions,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.sub)
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(key);
}

export async function verifyAdminSessionToken(
  token: string
): Promise<AdminSessionPayload | null> {
  try {
    const key = getSecretKey(
      "ADMIN_SESSION_SECRET",
      "dev-only-vrcell-admin-session-32chars"
    );
    const { payload } = await jwtVerify(token, key);
    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.fullName !== "string" ||
      typeof payload.roleSlug !== "string" ||
      !Array.isArray(payload.permissions)
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      fullName: payload.fullName,
      roleSlug: payload.roleSlug,
      permissions: payload.permissions.filter(
        (item): item is string => typeof item === "string"
      ),
    };
  } catch {
    return null;
  }
}

export function hasPermission(
  permissions: string[],
  requiredPermission: string
): boolean {
  return permissions.includes(requiredPermission);
}

export async function signEmployeeSessionToken(
  session: EmployeeSessionPayload
): Promise<string> {
  const key = getSecretKey(
    "ADMIN_SESSION_SECRET",
    "dev-only-vrcell-admin-session-32chars"
  );
  return new SignJWT({
    employeeId: session.employeeId,
    fullName: session.fullName,
    permissions: session.permissions,
    actorType: "EMPLOYEE",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.sub)
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(key);
}

export async function verifyEmployeeSessionToken(
  token: string
): Promise<EmployeeSessionPayload | null> {
  try {
    const key = getSecretKey(
      "ADMIN_SESSION_SECRET",
      "dev-only-vrcell-admin-session-32chars"
    );
    const { payload } = await jwtVerify(token, key);
    if (
      payload.actorType !== "EMPLOYEE" ||
      typeof payload.sub !== "string" ||
      typeof payload.employeeId !== "string" ||
      typeof payload.fullName !== "string" ||
      !Array.isArray(payload.permissions)
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      employeeId: payload.employeeId,
      fullName: payload.fullName,
      permissions: payload.permissions.filter(
        (item): item is string => typeof item === "string"
      ),
    };
  } catch {
    return null;
  }
}
