import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import {
  signCustomerAccessToken,
  verifyCustomerToken,
} from "@/shared/security/auth-security";
import { refreshTokenSchema } from "@/shared/security/auth-validation";

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = refreshTokenSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Refresh token is required." },
        { status: 400 }
      );
    }

    const verified = await verifyCustomerToken(
      parsed.data.refreshToken,
      "refresh"
    );
    if (!verified) {
      return NextResponse.json(
        { error: "Invalid or expired refresh token." },
        { status: 401 }
      );
    }

    const customer = await prisma.customer.findUnique({
      where: { id: verified.sub },
      select: {
        id: true,
        email: true,
        customerType: true,
        isActive: true,
      },
    });

    if (!customer || !customer.isActive || customer.customerType === "SUSPENDED") {
      return NextResponse.json(
        { error: "Account is inactive or suspended." },
        { status: 403 }
      );
    }

    const accessToken = await signCustomerAccessToken({
      sub: customer.id,
      email: customer.email ?? "",
      customerType: customer.customerType,
    });

    return NextResponse.json({
      accessToken,
      customerType: customer.customerType,
    });
  } catch (error) {
    console.error("Refresh token error:", error);
    return NextResponse.json(
      { error: "Unable to refresh session." },
      { status: 500 }
    );
  }
}
