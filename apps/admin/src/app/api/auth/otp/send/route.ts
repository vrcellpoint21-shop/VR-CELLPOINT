import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { generateSixDigitOtp, signOtpChallenge } from "@/lib/otp";

const sendOtpSchema = z.object({
  mobileNumber: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Enter a valid 10-digit mobile number."),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = sendOtpSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid mobile number." },
        { status: 400 }
      );
    }

    const { mobileNumber } = parsed.data;
    const customer = await prisma.customer.findUnique({
      where: { mobileNumber },
      select: { id: true, isActive: true, customerType: true },
    });

    if (!customer) {
      return NextResponse.json({
        registered: false,
        message:
          "This mobile number is not registered yet. Please register as a Customer or Business Partner.",
      });
    }

    if (!customer.isActive || customer.customerType === "SUSPENDED") {
      return NextResponse.json(
        { error: "Your account is suspended. Please contact support." },
        { status: 403 }
      );
    }

    const otp = generateSixDigitOtp();
    const otpToken = await signOtpChallenge(mobileNumber, otp);

    return NextResponse.json({
      registered: true,
      otpToken,
      ...(process.env.NODE_ENV !== "production" ? { devOtp: otp } : {}),
    });
  } catch (error) {
    console.error("Send OTP error:", error);
    return NextResponse.json(
      { error: "Unable to send OTP right now." },
      { status: 500 }
    );
  }
}
