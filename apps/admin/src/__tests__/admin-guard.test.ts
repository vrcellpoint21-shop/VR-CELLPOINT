import { describe, expect, it } from "vitest";
import { hasPermission } from "../shared/security/auth-security";

describe("VRShop1 Admin RBAC Permission Enforcement", () => {
  it("allows permissions explicitly assigned to role", () => {
    const permissions = ["products.read", "products.write", "inventory.read"];
    expect(hasPermission(permissions, "products.write")).toBe(true);
    expect(hasPermission(permissions, "inventory.read")).toBe(true);
    expect(hasPermission(permissions, "b2b.review")).toBe(false);
    expect(hasPermission(permissions, "settings.write")).toBe(false);
  });
});
