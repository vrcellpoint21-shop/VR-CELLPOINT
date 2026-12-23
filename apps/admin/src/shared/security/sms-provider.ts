/**
 * Configurable SMS OTP delivery service.
 * - Development / Testing: Uses fixed dev OTP (default "1234") unless OTP_USE_REAL_SMS="true".
 * - Production: Fixed OTP is strictly disabled; dispatches via configured SMS provider.
 */

export type OtpPurpose = "register" | "login" | "reset_password";

export function isFixedDevOtpEnabled(): boolean {
  if (process.env.OTP_ALLOW_TEST_OTP === "true") {
    return true;
  }
  if (process.env.NODE_ENV === "production") {
    return false;
  }
  return process.env.OTP_USE_REAL_SMS !== "true";
}

export function getDevOtpCode(): string {
  const configured = process.env.OTP_DEV_DEFAULT_CODE?.trim();
  if (configured && /^\d{4,6}$/.test(configured)) {
    return configured;
  }
  return "1234";
}

export async function sendSmsOtp(
  mobileNumber: string,
  otp: string,
  purpose: OtpPurpose
): Promise<void> {
  const provider = (process.env.SMS_PROVIDER ?? "").trim().toLowerCase();
  const appName = process.env.SMS_BRAND_NAME?.trim() || "VR Mall";
  const purposeLabel =
    purpose === "register"
      ? "registration"
      : purpose === "reset_password"
        ? "password reset"
        : "login";
  const message = `Your ${appName} ${purposeLabel} OTP is ${otp}. Valid for 10 minutes. Do not share it with anyone.`;

  if (!provider || provider === "console" || provider === "dev") {
    if (process.env.NODE_ENV === "production" && !isFixedDevOtpEnabled()) {
      throw new Error(
        "SMS_PROVIDER must be configured in production to send OTPs."
      );
    }
    console.info(`[DEV SMS OTP] +91${mobileNumber} (${purpose}): ${otp}`);
    return;
  }

  if (provider === "twilio") {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_FROM_NUMBER;
    if (!sid || !token || !from) {
      throw new Error("Twilio SMS credentials are incomplete.");
    }
    const body = new URLSearchParams({
      To: `+91${mobileNumber}`,
      From: from,
      Body: message,
    });
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: body.toString(),
      }
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Twilio SMS failed (${res.status}): ${errText}`);
    }
    return;
  }

  if (provider === "msg91") {
    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_TEMPLATE_ID;
    if (!authKey || !templateId) {
      throw new Error("MSG91 SMS credentials are incomplete.");
    }
    const res = await fetch("https://control.msg91.com/api/v5/otp", {
      method: "POST",
      headers: {
        authkey: authKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        template_id: templateId,
        mobile: `91${mobileNumber}`,
        otp,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`MSG91 SMS failed (${res.status}): ${errText}`);
    }
    return;
  }

  if (provider === "fast2sms") {
    const apiKey = process.env.FAST2SMS_API_KEY;
    if (!apiKey) {
      throw new Error("FAST2SMS_API_KEY is missing.");
    }
    const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: {
        authorization: apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        route: "otp",
        variables_values: otp,
        numbers: mobileNumber,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Fast2SMS failed (${res.status}): ${errText}`);
    }
    return;
  }

  if (provider === "webhook") {
    const url = process.env.SMS_WEBHOOK_URL;
    if (!url) {
      throw new Error("SMS_WEBHOOK_URL is missing.");
    }
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.SMS_WEBHOOK_AUTH_HEADER
          ? { Authorization: process.env.SMS_WEBHOOK_AUTH_HEADER }
          : {}),
      },
      body: JSON.stringify({
        mobileNumber: `+91${mobileNumber}`,
        otp,
        purpose,
        message,
      }),
    });
    if (!res.ok) {
      throw new Error(`SMS webhook failed (${res.status})`);
    }
    return;
  }

  throw new Error(`Unsupported SMS_PROVIDER: ${provider}`);
}
