import { SignJWT, jwtVerify } from "jose";

function getOtpSecret(): Uint8Array {
  const secret =
    process.env.JWT_ACCESS_SECRET || "dev-only-vrcell-otp-secret-32chars";
  return new TextEncoder().encode(secret);
}

export function generateSixDigitOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function signOtpChallenge(
  mobileNumber: string,
  otp: string
): Promise<string> {
  return new SignJWT({ mobileNumber, otp, purpose: "login_otp" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(getOtpSecret());
}

export async function verifyOtpChallenge(
  otpToken: string,
  mobileNumber: string,
  otp: string
): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(otpToken, getOtpSecret());
    return (
      payload.purpose === "login_otp" &&
      payload.mobileNumber === mobileNumber &&
      payload.otp === otp
    );
  } catch {
    return false;
  }
}
