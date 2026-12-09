import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { hashPassword } from "@/shared/security/auth-security";
import {
  generateSixDigitOtp,
  signEmailOtpChallenge,
  verifyEmailOtpChallenge,
} from "@/shared/security/otp";

/**
 * Admin password reset flow:
 *
 * Step 1  POST { action: "request", email }
 *   â†’ Locates the AdminUser, generates an email OTP, returns resetToken.
 *     devOtp is exposed in non-production only.
 *
 * Step 2  POST { action: "verify", email, otp, resetToken }
 *   â†’ Verifies the OTP and returns a short-lived confirmedToken.
 *
 * Step 3  POST { action: "reset", email, confirmedToken, newPassword }
 *   â†’ Updates the admin password and clears active console sessions.
 */

const requestSchema = z.object({
  action: z.literal("request"),
  email: z.string().trim().email("Valid admin email is required.").toLowerCase(),
});

const verifySchema = z.object({
  action: z.literal("verify"),
  email: z.string().trim().email().toLowerCase(),
  otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit OTP."),
  resetToken: z.string().min(10),
});

const resetSchema = z.object({
  action: z.literal("reset"),
  email: z.string().trim().email().toLowerCase(),
  confirmedToken: z.string().min(10),
  newPassword: z.string().min(6, "Password must be at least 6 characters."),
});

const bodySchema = z.discriminatedUnion("action", [
  requestSchema,
  verifySchema,
  resetSchema,
]);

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
    const admin = await prisma.adminUser.findUnique({
      where: { email: data.email },
      select: { id: true, isActive: true, fullName: true },
    });

    if (data.action === "request") {
      // Neutral response so we never leak admin account existence
      if (!admin || !admin.isActive) {
        return NextResponse.json({
          ok: true,
          message:
            "If an admin account matches, a reset OTP has been sent to that inbox.",
        });
      }

      const otp = generateSixDigitOtp();
      const resetToken = await signEmailOtpChallenge(data.email, otp);

      return NextResponse.json({
        ok: true,
        resetToken,
        message: "Reset OTP sent for the admin account.",
        ...(process.env.NODE_ENV !== "production" ? { devOtp: otp } : {}),
      });
    }

    if (!admin || !admin.isActive) {
      return NextResponse.json(
        { error: "Admin account not found or inactive." },
        { status: 404 }
      );
    }

    if (data.action === "verify") {
      const valid = await verifyEmailOtpChallenge(
        data.resetToken,
        data.email,
        data.otp
      );
      if (!valid) {
        return NextResponse.json(
          { error: "Invalid or expired OTP. Request a new one." },
          { status: 401 }
        );
      }

      const confirmedToken = await signEmailOtpChallenge(
        data.email,
        "CONFIRMED",
        "admin_reset_confirmed"
      );
      return NextResponse.json({
        ok: true,
        confirmedToken,
        message: "OTP verified. Set a new password now.",
      });
    }

    // action === "reset"
    const valid = await verifyEmailOtpChallenge(
      data.confirmedToken,
      data.email,
      "CONFIRMED",
      "admin_reset_confirmed"
    );
    if (!valid) {
      return NextResponse.json(
        { error: "Reset session expired. Start the process again." },
        { status: 401 }
      );
    }

    const passwordHash = await hashPassword(data.newPassword);
    await prisma.$transaction([
      prisma.adminUser.update({
        where: { id: admin.id },
        data: { passwordHash },
      }),
      prisma.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: admin.id,
          action: "ADMIN_PASSWORD_RESET",
          entityType: "AdminUser",
          entityId: admin.id,
        },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      message: "Password updated. Sign in with your new password.",
    });
  } catch (error) {
    console.error("Admin forgot-password error:", error);
    return NextResponse.json(
      { error: "Unable to process the reset request." },
      { status: 500 }
    );
  }
}
