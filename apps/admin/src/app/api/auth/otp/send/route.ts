import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { generateOtpCode, signOtpChallenge } from "@/shared/security/otp";
import { isFixedDevOtpEnabled, sendSmsOtp } from "@/shared/security/sms-provider";

const sendOtpSchema = z.object({
  mobileNumber: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Enter a valid 10-digit mobile number."),
  purpose: z.enum(["login", "register"]).optional().default("login"),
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

    const { mobileNumber, purpose } = parsed.data;
    const customer = await prisma.customer.findUnique({
      where: { mobileNumber },
      select: { id: true, isActive: true, customerType: true },
    });

    if (purpose === "register") {
      if (customer) {
        return NextResponse.json(
          {
            registered: true,
            error: "This mobile number is already registered. Please sign in.",
          },
          { status: 409 }
        );
      }
      const otp = generateOtpCode();
      await sendSmsOtp(mobileNumber, otp, "register");
      const otpToken = await signOtpChallenge(mobileNumber, otp, "register_otp");
      return NextResponse.json({
        registered: false,
        otpToken,
        ...(isFixedDevOtpEnabled() ? { devOtp: otp } : {}),
      });
    }

    if (!customer) {
      return NextResponse.json({
        registered: false,
        message:
          "This mobile number is not registered yet. Please register as a B2C or B2B Customer.",
      });
    }

    if (!customer.isActive || customer.customerType === "SUSPENDED") {
      return NextResponse.json(
        { error: "Your account is suspended. Please contact support." },
        { status: 403 }
      );
    }

    const otp = generateOtpCode();
    await sendSmsOtp(mobileNumber, otp, "login");
    const otpToken = await signOtpChallenge(mobileNumber, otp, "login_otp");

    return NextResponse.json({
      registered: true,
      otpToken,
      ...(isFixedDevOtpEnabled() ? { devOtp: otp } : {}),
    });
  } catch (error) {
    console.error("Send OTP error:", error);
    return NextResponse.json(
      { error: "Unable to send OTP right now." },
      { status: 500 }
    );
  }
}
