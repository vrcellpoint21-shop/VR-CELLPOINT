import { describe, expect, it } from "vitest";
import {
  ALL_EMPLOYEE_PERMISSION_CODES,
  EMPLOYEE_PERMISSION_MODULES,
  READ_ONLY_EMPLOYEE_PERMISSION_CODES,
} from "../shared/config/employee-permissions";
import {
  hasPermission,
  signEmployeeSessionToken,
  verifyEmployeeSessionToken,
} from "../shared/security/auth-security";

describe("Employee Permissions & Auth", () => {
  it("defines unique permission codes across all employee modules", () => {
    expect(EMPLOYEE_PERMISSION_MODULES.length).toBeGreaterThanOrEqual(15);
    expect(new Set(ALL_EMPLOYEE_PERMISSION_CODES).size).toBe(
      ALL_EMPLOYEE_PERMISSION_CODES.length
    );
    expect(READ_ONLY_EMPLOYEE_PERMISSION_CODES.every((p) => p.endsWith(".read"))).toBe(
      true
    );
  });

  it("signs and verifies employee session tokens with granted permissions", async () => {
    const token = await signEmployeeSessionToken({
      sub: "emp-db-1",
      employeeId: "EMP-1001",
      fullName: "Ravi Kumar",
      permissions: ["orders.read", "orders.write"],
    });
    const verified = await verifyEmployeeSessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.employeeId).toBe("EMP-1001");
    expect(hasPermission(verified?.permissions ?? [], "orders.read")).toBe(true);
    expect(hasPermission(verified?.permissions ?? [], "products.write")).toBe(false);
  });
});
