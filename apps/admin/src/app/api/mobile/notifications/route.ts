import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { verifyCustomerToken } from "@/shared/security/auth-security";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;
  if (!bearerToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const verified = await verifyCustomerToken(bearerToken, "access");
  if (!verified) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const notifications = await prisma.notification.findMany({
    where: { customerId: verified.sub },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json({ notifications });
}

export async function PATCH(request: Request) {
  const authHeader = request.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;
  if (!bearerToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const verified = await verifyCustomerToken(bearerToken, "access");
  if (!verified) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  await prisma.notification.updateMany({
    where: { customerId: verified.sub, isRead: false },
    data: { isRead: true },
  });

  return NextResponse.json({ ok: true });
}
