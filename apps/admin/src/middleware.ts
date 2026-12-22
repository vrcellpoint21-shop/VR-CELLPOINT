import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  EMPLOYEE_SESSION_COOKIE,
  verifyAdminSessionToken,
  verifyEmployeeSessionToken,
} from "./shared/security/auth-security";

const PUBLIC_PATHS = [
  "/login",
  "/employee/login",
  "/forgot-password",
  "/reset-password",
  "/verify-otp",
  "/session-expired",
  "/access-denied",
  "/icon.png",
];

function applyCorsHeaders(res: NextResponse, origin: string | null) {
  res.headers.set("Access-Control-Allow-Origin", origin ?? "*");
  res.headers.set(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS"
  );
  res.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );
  res.headers.set("Vary", "Origin");
  return res;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const origin = request.headers.get("origin");

  if (
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/b2b") ||
    pathname.startsWith("/api/mobile") ||
    pathname.startsWith("/api/orders") ||
    pathname.startsWith("/api/payments") ||
    pathname.startsWith("/api/media") ||
    pathname.startsWith("/api/health")
  ) {
    if (request.method === "OPTIONS") {
      return applyCorsHeaders(new NextResponse(null, { status: 204 }), origin);
    }
    return applyCorsHeaders(NextResponse.next(), origin);
  }

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/admin/auth") ||
    pathname.startsWith("/api/employee/auth") ||
    PUBLIC_PATHS.includes(pathname) ||
    pathname.endsWith(".png") ||
    pathname.endsWith(".svg") ||
    pathname.endsWith(".ico")
  ) {
    return NextResponse.next();
  }

  const adminToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const adminSession = adminToken ? await verifyAdminSessionToken(adminToken) : null;
  const empToken = request.cookies.get(EMPLOYEE_SESSION_COOKIE)?.value;
  const empSession = empToken ? await verifyEmployeeSessionToken(empToken) : null;

  if (pathname === "/employee" || pathname.startsWith("/employee/")) {
    if (!empSession) {
      return NextResponse.redirect(new URL("/employee/login", request.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/admin")) {
    if (!adminSession && !empSession) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.next();
  }

  if (!adminSession) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
