import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { hashPassword } from "@/shared/security/auth-security";
import {
  generateOtpCode,
  signOtpChallenge,
  verifyOtpChallenge,
} from "@/shared/security/otp";
import { isFixedDevOtpEnabled, sendSmsOtp } from "@/shared/security/sms-provider";

function maskMobileHint(mobile: string, email: string): string {
  const digits = mobile.replace(/\D/g, "");
  if (digits.length >= 4) {
    return `${"*".repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
  }
  const [local, domain] = email.split("@");
  if (local && domain) {
    return `${local.slice(0, 2)}***@${domain}`;
  }
  return "registered contact";
}

async function findCustomerByIdentifier(identifier: string) {
  const trimmed = identifier.trim();
  const normalizedEmail = trimmed.toLowerCase();
  return prisma.customer.findFirst({
    where: {
      OR: [
        { email: normalizedEmail },
        { mobileNumber: trimmed },
      ],
    },
    select: {
      id: true,
      email: true,
      mobileNumber: true,
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      action?: string;
      identifier?: string;
      otp?: string;
      resetToken?: string;
      confirmedToken?: string;
      newPassword?: string;
    };

    const action = body.action?.trim();
    const identifier = body.identifier?.trim() ?? "";
    const normalizedIdentifier = identifier.toLowerCase();

    if (!identifier) {
      return NextResponse.json(
        { error: "Email or mobile number is required." },
        { status: 400 }
      );
    }

    if (action === "request") {
      const customer = await findCustomerByIdentifier(identifier);
      if (!customer) {
        return NextResponse.json(
          { error: "No account found with that email or mobile number." },
          { status: 404 }
        );
      }

      const otp = generateOtpCode();
      if (customer.mobileNumber) {
        await sendSmsOtp(customer.mobileNumber, otp, "reset_password");
      }
      const resetToken = await signOtpChallenge(
        normalizedIdentifier,
        otp,
        "reset_otp"
      );

      return NextResponse.json({
        ok: true,
        resetToken,
        mobileHint: maskMobileHint(customer.mobileNumber ?? "", customer.email ?? ""),
        ...(isFixedDevOtpEnabled() ? { devOtp: otp } : {}),
      });
    }

    if (action === "verify") {
      const otp = body.otp?.trim() ?? "";
      const resetToken = body.resetToken?.trim() ?? "";

      if (!otp || !resetToken) {
        return NextResponse.json(
          { error: "OTP and reset token are required." },
          { status: 400 }
        );
      }

      const valid = await verifyOtpChallenge(
        resetToken,
        normalizedIdentifier,
        otp,
        "reset_otp"
      );

      if (!valid) {
        return NextResponse.json(
          { error: "Invalid or expired OTP. Please try again." },
          { status: 400 }
        );
      }

      const confirmedToken = await signOtpChallenge(
        normalizedIdentifier,
        "VERIFIED",
        "reset_confirmed"
      );

      return NextResponse.json({
        ok: true,
        confirmedToken,
      });
    }

    if (action === "reset") {
      const confirmedToken = body.confirmedToken?.trim() ?? "";
      const newPassword = body.newPassword ?? "";

      if (!confirmedToken) {
        return NextResponse.json(
          { error: "Reset confirmation token is required." },
          { status: 400 }
        );
      }

      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "Password must be at least 6 characters." },
          { status: 400 }
        );
      }

      const valid = await verifyOtpChallenge(
        confirmedToken,
        normalizedIdentifier,
        "VERIFIED",
        "reset_confirmed"
      );

      if (!valid) {
        return NextResponse.json(
          { error: "Reset session expired. Please request a new OTP." },
          { status: 400 }
        );
      }

      const customer = await findCustomerByIdentifier(identifier);
      if (!customer) {
        return NextResponse.json(
          { error: "Customer account not found." },
          { status: 404 }
        );
      }

      const passwordHash = await hashPassword(newPassword);
      await prisma.customer.update({
        where: { id: customer.id },
        data: { passwordHash },
      });

      return NextResponse.json({
        ok: true,
        message: "Password updated successfully.",
      });
    }

    return NextResponse.json(
      { error: "Unsupported forgot-password action." },
      { status: 400 }
    );
  } catch (error) {
    console.error("POST /api/auth/forgot-password error:", error);
    return NextResponse.json(
      { error: "Unable to process password reset request." },
      { status: 500 }
    );
  }
}
