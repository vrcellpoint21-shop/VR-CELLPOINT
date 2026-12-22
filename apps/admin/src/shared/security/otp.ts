import crypto from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { getDevOtpCode, isFixedDevOtpEnabled } from "./sms-provider";

const MAX_OTP_ATTEMPTS = 5;
const otpAttempts = new Map<string, number>();
const consumedJtis = new Set<string>();

export type MobileOtpPurpose =
  | "login_otp"
  | "register_otp"
  | "register_verified"
  | "reset_otp"
  | "reset_confirmed";

function getOtpSecret(): Uint8Array {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (secret && secret.length >= 16) {
    return new TextEncoder().encode(secret);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_ACCESS_SECRET must be configured in production.");
  }
  return new TextEncoder().encode("dev-only-vrcell-otp-secret-32chars");
}

/**
 * Generates an OTP code:
 * - In development/testing (when OTP_USE_REAL_SMS !== "true"): returns configurable default ("1234").
 * - In production: always generates a cryptographically random 4-digit OTP.
 */
export function generateOtpCode(): string {
  if (isFixedDevOtpEnabled()) {
    return getDevOtpCode();
  }
  return String(crypto.randomInt(1000, 10000));
}

/**
 * @deprecated Use generateOtpCode(). Kept for backwards compatibility.
 */
export function generateSixDigitOtp(): string {
  return generateOtpCode();
}

function recordAttemptAndConsume(jti: string | undefined, matched: boolean): boolean {
  if (!jti || consumedJtis.has(jti)) {
    return false;
  }
  const attempts = (otpAttempts.get(jti) ?? 0) + 1;
  otpAttempts.set(jti, attempts);
  if (matched) {
    consumedJtis.add(jti);
    otpAttempts.delete(jti);
    return true;
  }
  if (attempts >= MAX_OTP_ATTEMPTS) {
    consumedJtis.add(jti);
    otpAttempts.delete(jti);
  }
  return false;
}

export async function signOtpChallenge(
  mobileNumber: string,
  otp: string,
  purpose: MobileOtpPurpose = "login_otp"
): Promise<string> {
  return new SignJWT({ mobileNumber, otp, purpose })
    .setProtectedHeader({ alg: "HS256" })
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(getOtpSecret());
}

export async function verifyOtpChallenge(
  otpToken: string,
  mobileNumber: string,
  otp: string,
  purpose: MobileOtpPurpose = "login_otp"
): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(otpToken, getOtpSecret());
    const matched =
      payload.purpose === purpose &&
      payload.mobileNumber === mobileNumber &&
      payload.otp === otp;
    return recordAttemptAndConsume(payload.jti, matched);
  } catch {
    return false;
  }
}

/**
 * Email-bound OTP challenge for admin password reset (AdminUser accounts do
 * not necessarily have a mobile number, so the challenge binds to email).
 */
export async function signEmailOtpChallenge(
  email: string,
  otp: string,
  purpose: "admin_reset" | "admin_reset_confirmed" = "admin_reset"
): Promise<string> {
  return new SignJWT({ email, otp, purpose })
    .setProtectedHeader({ alg: "HS256" })
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(getOtpSecret());
}

export async function verifyEmailOtpChallenge(
  otpToken: string,
  email: string,
  otp: string,
  purpose: "admin_reset" | "admin_reset_confirmed" = "admin_reset"
): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(otpToken, getOtpSecret());
    const matched =
      payload.purpose === purpose &&
      payload.email === email &&
      payload.otp === otp;
    return recordAttemptAndConsume(payload.jti, matched);
  } catch {
    return false;
  }
}
