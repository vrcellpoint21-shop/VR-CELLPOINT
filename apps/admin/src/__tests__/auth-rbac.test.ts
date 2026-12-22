import { describe, expect, it } from "vitest";
import {
  hasPermission,
  hashPassword,
  signAdminSessionToken,
  signCustomerAccessToken,
  signCustomerRefreshToken,
  verifyAdminSessionToken,
  verifyCustomerToken,
  verifyPassword,
} from "../shared/security/auth-security";
import {
  adminLoginSchema,
  customerLoginSchema,
  customerRegisterSchema,
} from "../shared/security/auth-validation";
import { signOtpChallenge, verifyOtpChallenge } from "../shared/security/otp";

describe("VRShop1 Auth & Security", () => {
  it("hashes and verifies passwords with bcrypt", async () => {
    const hash = await hashPassword("SecretPass#123");
    expect(hash).not.toBe("SecretPass#123");
    expect(await verifyPassword("SecretPass#123", hash)).toBe(true);
    expect(await verifyPassword("WrongPass", hash)).toBe(false);
  });

  it("signs and verifies customer access and refresh JWTs", async () => {
    const access = await signCustomerAccessToken({
      sub: "cust_1",
      email: "buyer@example.com",
      customerType: "B2C",
    });
    const refresh = await signCustomerRefreshToken({
      sub: "cust_1",
      email: "buyer@example.com",
      customerType: "B2C",
    });

    const verifiedAccess = await verifyCustomerToken(access, "access");
    expect(verifiedAccess?.sub).toBe("cust_1");
    expect(verifiedAccess?.customerType).toBe("B2C");

    // Cross-type token use must fail
    expect(await verifyCustomerToken(access, "refresh")).toBeNull();
    expect(await verifyCustomerToken(refresh, "access")).toBeNull();

    const verifiedRefresh = await verifyCustomerToken(refresh, "refresh");
    expect(verifiedRefresh?.sub).toBe("cust_1");
  });

  it("signs and verifies admin session JWT and RBAC permissions", async () => {
    const token = await signAdminSessionToken({
      sub: "admin_1",
      email: "admin@VRShop1.com",
      fullName: "Super Admin",
      roleSlug: "super_admin",
      permissions: ["b2b.review", "pricing.write"],
    });

    const session = await verifyAdminSessionToken(token);
    expect(session?.roleSlug).toBe("super_admin");
    expect(hasPermission(session?.permissions ?? [], "b2b.review")).toBe(true);
    expect(hasPermission(session?.permissions ?? [], "admins.manage")).toBe(false);
  });

  it("validates customer and admin auth schemas", () => {
    expect(
      customerRegisterSchema.safeParse({
        fullName: "Ravi Kumar",
        email: "Ravi@Example.com",
        mobileNumber: "9876543210",
        password: "Password123",
        otpVerifiedToken: "verified-otp-jwt-token",
        accountType: "B2C",
      }).success
    ).toBe(true);

    expect(
      customerLoginSchema.safeParse({
        identifier: "9876543210",
        password: "Password123",
      }).success
    ).toBe(true);

    expect(
      adminLoginSchema.safeParse({
        email: "admin@VRShop1.com",
        password: "Admin@123456",
      }).success
    ).toBe(true);
  });

  it("signs and verifies mobile login OTP challenges", async () => {
    const token = await signOtpChallenge("9876543210", "482910");
    expect(await verifyOtpChallenge(token, "9876543210", "482910")).toBe(true);
    expect(await verifyOtpChallenge(token, "9876543210", "000000")).toBe(false);
    expect(await verifyOtpChallenge(token, "9999999999", "482910")).toBe(false);
  });
});
