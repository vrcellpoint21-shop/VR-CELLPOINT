import crypto from "crypto";
import { describe, expect, it } from "vitest";
import { verifyCashfreeWebhookSignature } from "../features/orders/services/payments";
import { canTransitionOrderStatus } from "../features/orders/services/orders";

describe("VRShop1 Payments & Orders", () => {
  it("verifies Cashfree HMAC-SHA256 webhook signatures", () => {
    const secret = "test_webhook_secret_key";
    const timestamp = "1700000000";
    const rawBody = JSON.stringify({ type: "PAYMENT_SUCCESS_WEBHOOK" });
    const validSig = crypto
      .createHmac("sha256", secret)
      .update(`${timestamp}${rawBody}`)
      .digest("base64");

    expect(
      verifyCashfreeWebhookSignature({
        rawBody,
        timestamp,
        signature: validSig,
        secret,
      })
    ).toBe(true);

    expect(
      verifyCashfreeWebhookSignature({
        rawBody,
        timestamp,
        signature: "tampered_sig",
        secret,
      })
    ).toBe(false);
  });

  it("enforces valid order status transitions", () => {
    expect(canTransitionOrderStatus("PENDING", "CONFIRMED")).toBe(true);
    expect(canTransitionOrderStatus("CONFIRMED", "PROCESSING")).toBe(true);
    expect(canTransitionOrderStatus("SHIPPED", "CANCELLED")).toBe(false);
    expect(canTransitionOrderStatus("DELIVERED", "RETURNED")).toBe(true);
  });
});
