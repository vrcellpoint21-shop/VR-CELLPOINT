import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import {
  signCustomerAccessToken,
  signCustomerRefreshToken,
} from "@/shared/security/auth-security";
import { verifyOtpChallenge } from "@/shared/security/otp";

const verifyOtpSchema = z.object({
  mobileNumber: z.string().trim().regex(/^\d{10}$/),
  otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit OTP."),
  otpToken: z.string().min(10),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = verifyOtpSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid OTP input." },
        { status: 400 }
      );
    }

    const valid = await verifyOtpChallenge(
      parsed.data.otpToken,
      parsed.data.mobileNumber,
      parsed.data.otp
    );
    if (!valid) {
      return NextResponse.json(
        { message: "Invalid or expired OTP. Please request a new OTP." },
        { status: 401 }
      );
    }

    const customer = await prisma.customer.findUnique({
      where: { mobileNumber: parsed.data.mobileNumber },
      include: {
        b2bApplication: { select: { businessName: true } },
      },
    });

    if (!customer || !customer.isActive || customer.customerType === "SUSPENDED") {
      return NextResponse.json(
        { message: "Account is inactive or suspended." },
        { status: 403 }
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
    console.error("Verify OTP error:", error);
    return NextResponse.json(
      { message: "Unable to verify OTP." },
      { status: 500 }
    );
  }
}
