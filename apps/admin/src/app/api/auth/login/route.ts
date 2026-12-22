import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import {
  signCustomerAccessToken,
  signCustomerRefreshToken,
  verifyPassword,
} from "@/shared/security/auth-security";
import { customerLoginSchema } from "@/shared/security/auth-validation";

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = customerLoginSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid login input." },
        { status: 400 }
      );
    }

    const identifier = parsed.data.identifier.trim().toLowerCase();
    const digitsOnly = identifier.replace(/[\s\-+]/g, "");

    const customer = await prisma.customer.findFirst({
      where: {
        OR: [{ email: identifier }, { mobileNumber: digitsOnly }],
      },
      include: {
        b2bApplication: {
          select: { businessName: true, status: true },
        },
      },
    });

    if (!customer) {
      return NextResponse.json(
        {
          registered: false,
          message:
            "Your mobile number is not registered. Would you like to create a new customer account?",
        },
        { status: 404 }
      );
    }

    if (
      parsed.data.loginScope === "B2C" &&
      customer.customerType !== "B2C"
    ) {
      if (customer.customerType === "SUSPENDED" || !customer.isActive) {
        return NextResponse.json(
          { message: "Your account is suspended. Please contact support." },
          { status: 403 }
        );
      }
      return NextResponse.json(
        {
          message:
            "This mobile number belongs to a B2B account. Please use the B2B authentication flow.",
        },
        { status: 403 }
      );
    }

    if (!customer.isActive || customer.customerType === "SUSPENDED") {
      return NextResponse.json(
        { message: "Your account is suspended. Please contact support." },
        { status: 403 }
      );
    }

    const passwordOk = await verifyPassword(
      parsed.data.password,
      customer.passwordHash
    );
    if (!passwordOk) {
      return NextResponse.json(
        { message: "Invalid email/mobile number or password." },
        { status: 401 }
      );
    }

    const [accessToken, refreshToken] = await Promise.all([
      signCustomerAccessToken({
        sub: customer.id,
        email: customer.email ?? "",
        customerType: customer.customerType,
      }),
      signCustomerRefreshToken({
        sub: customer.id,
        email: customer.email ?? "",
        customerType: customer.customerType,
      }),
    ]);

    return NextResponse.json({
      accessToken,
      refreshToken,
      user: {
        id: customer.id,
        fullName: customer.fullName,
        email: customer.email ?? "",
        mobileNumber: customer.mobileNumber,
        customerType: customer.customerType,
        businessName: customer.b2bApplication?.businessName,
      },
    });
  } catch (error) {
    console.error("Customer login error:", error);
    return NextResponse.json(
      { message: "Unable to sign in right now." },
      { status: 500 }
    );
  }
}
