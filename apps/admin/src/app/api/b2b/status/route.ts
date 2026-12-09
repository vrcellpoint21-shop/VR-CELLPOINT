import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { verifyCustomerToken } from "@/shared/security/auth-security";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const verified = await verifyCustomerToken(token, "access");
  if (!verified) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const app = await prisma.b2BApplication.findUnique({
    where: { customerId: verified.sub },
    select: {
      id: true,
      businessName: true,
      status: true,
      reviewNotes: true,
      updatedAt: true,
    },
  });

  if (!app) {
    return NextResponse.json({ application: null });
  }

  return NextResponse.json({
    application: {
      referenceCode: app.id.slice(-8).toUpperCase(),
      businessName: app.businessName,
      status: app.status,
      reviewNotes: app.reviewNotes,
    },
  });
}
