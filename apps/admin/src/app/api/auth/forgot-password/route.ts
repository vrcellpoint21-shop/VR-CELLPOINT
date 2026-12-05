import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth-security";

const forgotSchema = z.object({
  identifier: z.string().trim().min(3, "Email or 10-digit mobile is required"),
  newPassword: z.string().min(6).optional(),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = forgotSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request." },
        { status: 400 }
      );
    }

    const identifier = parsed.data.identifier.trim().toLowerCase();
    const digitsOnly = identifier.replace(/[\s\-+]/g, "");

    const customer = await prisma.customer.findFirst({
      where: {
        OR: [{ email: identifier }, { mobileNumber: digitsOnly }],
      },
      select: { id: true },
    });

    if (customer && parsed.data.newPassword) {
      const passwordHash = await hashPassword(parsed.data.newPassword);
      await prisma.customer.update({
        where: { id: customer.id },
        data: { passwordHash },
      });
      return NextResponse.json({
        ok: true,
        message: "Password updated successfully. You can now sign in.",
      });
    }

    return NextResponse.json({
      ok: true,
      message:
        "If an account matches this email or mobile number, password reset instructions have been sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { error: "Unable to process password reset request." },
      { status: 500 }
    );
  }
}
