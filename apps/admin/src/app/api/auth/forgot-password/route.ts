import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth-security";
import {
  generateSixDigitOtp,
  signOtpChallenge,
  verifyOtpChallenge,
} from "@/lib/otp";

/**
 * Forgot-password flow — three distinct actions in one endpoint:
 *
 * Step 1  POST { action: "request", identifier }
 *   → Looks up account, generates OTP, returns resetToken (OTP JWT).
 *     devOtp is exposed in non-production only.
 *
 * Step 2  POST { action: "verify", identifier, otp, resetToken }
 *   → Verifies OTP. Returns a short-lived confirmedToken that gates Step 3.
 *     (We reuse signOtpChallenge with purpose "reset_confirmed" to avoid
 *      a separate token type.)
 *
 * Step 3  POST { action: "reset", identifier, confirmedToken, newPassword }
 *   → Verifies confirmedToken, then updates the password.
 */

const requestSchema = z.object({
  action: z.literal("request"),
  identifier: z.string().trim().min(3, "Email or 10-digit mobile is required."),
});

const verifySchema = z.object({
  action: z.literal("verify"),
  identifier: z.string().trim().min(3),
  otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit OTP."),
  resetToken: z.string().min(10),
});

const resetSchema = z.object({
  action: z.literal("reset"),
  identifier: z.string().trim().min(3),
  confirmedToken: z.string().min(10),
  newPassword: z.string().min(6, "Password must be at least 6 characters."),
});

const bodySchema = z.discriminatedUnion("action", [
  requestSchema,
  verifySchema,
  resetSchema,
]);

function normaliseIdentifier(raw: string): { email?: string; mobile?: string } {
  const trimmed = raw.trim().toLowerCase();
  const digits = trimmed.replace(/[\s\-+]/g, "");
  if (/^\d{10}$/.test(digits)) return { mobile: digits };
  return { email: trimmed };
}

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    if (!raw) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request." },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // ── Step 1: Request OTP ───────────────────────────────────────────────
    if (data.action === "request") {
      const { email, mobile } = normaliseIdentifier(data.identifier);
      const customer = await prisma.customer.findFirst({
        where: email ? { email } : { mobileNumber: mobile },
        select: { id: true, isActive: true, customerType: true, mobileNumber: true },
      });

      // Always return a neutral response so we don't leak account existence
      if (!customer || !customer.isActive || customer.customerType === "SUSPENDED") {
        return NextResponse.json({
          ok: true,
          message:
            "If an account matches, a reset OTP has been sent to the registered mobile number.",
        });
      }

      const otp = generateSixDigitOtp();
      // Use the customer's registered mobile number as the OTP channel
      const resetToken = await signOtpChallenge(customer.mobileNumber, otp, "reset_otp");

      return NextResponse.json({
        ok: true,
        resetToken,
        // Mobile number hint (last 4 digits only) for the UI
        mobileHint: customer.mobileNumber.slice(-4),
        message: "OTP sent to your registered mobile number.",
        ...(process.env.NODE_ENV !== "production" ? { devOtp: otp } : {}),
      });
    }

    // ── Step 2: Verify OTP ────────────────────────────────────────────────
    if (data.action === "verify") {
      const { email, mobile } = normaliseIdentifier(data.identifier);
      const customer = await prisma.customer.findFirst({
        where: email ? { email } : { mobileNumber: mobile },
        select: { id: true, mobileNumber: true, isActive: true, customerType: true },
      });

      if (!customer || !customer.isActive || customer.customerType === "SUSPENDED") {
        return NextResponse.json(
          { error: "Invalid or expired OTP. Please request a new one." },
          { status: 401 }
        );
      }

      const valid = await verifyOtpChallenge(
        data.resetToken,
        customer.mobileNumber,
        data.otp,
        "reset_otp"
      );

      if (!valid) {
        return NextResponse.json(
          { error: "Invalid or expired OTP. Please request a new one." },
          { status: 401 }
        );
      }

      // Issue a short-lived "confirmed" token
      const confirmedToken = await signOtpChallenge(
        customer.mobileNumber,
        "CONFIRMED",
        "reset_confirmed"
      );

      return NextResponse.json({
        ok: true,
        confirmedToken,
        message: "OTP verified. You can now set a new password.",
      });
    }

    // ── Step 3: Reset password ────────────────────────────────────────────
    if (data.action === "reset") {
      const { email, mobile } = normaliseIdentifier(data.identifier);
      const customer = await prisma.customer.findFirst({
        where: email ? { email } : { mobileNumber: mobile },
        select: { id: true, mobileNumber: true, isActive: true, customerType: true },
      });

      if (!customer || !customer.isActive || customer.customerType === "SUSPENDED") {
        return NextResponse.json(
          {
            error:
              "Password reset session expired. Please start the process again.",
          },
          { status: 401 }
        );
      }

      // Confirm the token is a valid "CONFIRMED" reset token for this mobile
      const valid = await verifyOtpChallenge(
        data.confirmedToken,
        customer.mobileNumber,
        "CONFIRMED",
        "reset_confirmed"
      );

      if (!valid) {
        return NextResponse.json(
          {
            error:
              "Password reset session expired. Please start the process again.",
          },
          { status: 401 }
        );
      }

      const passwordHash = await hashPassword(data.newPassword);
      await prisma.customer.update({
        where: { id: customer.id },
        data: { passwordHash },
      });

      return NextResponse.json({
        ok: true,
        message: "Password updated successfully. You can now sign in.",
      });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { error: "Unable to process password reset request." },
      { status: 500 }
    );
  }
}
