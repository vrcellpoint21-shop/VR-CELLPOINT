import crypto from "crypto";

/**
 * Verifies Cashfree webhook HMAC-SHA256 signature (x-webhook-timestamp + rawBody).
 */
export function verifyCashfreeWebhookSignature(params: {
  rawBody: string;
  timestamp: string;
  signature: string;
  secret: string;
}): boolean {
  if (!params.timestamp || !params.signature || !params.secret) {
    return false;
  }
  const signedPayload = `${params.timestamp}${params.rawBody}`;
  const expected = crypto
    .createHmac("sha256", params.secret)
    .update(signedPayload)
    .digest("base64");

  const expectedBuf = Buffer.from(expected);
  const actualBuf = Buffer.from(params.signature);
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}
