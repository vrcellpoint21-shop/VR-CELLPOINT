import { describe, expect, it } from "vitest";
import { formatCustomerId } from "@/shared/utils/customer-id";

describe("Customer ID Generator", () => {
  it("formats B2B and B2C customer IDs as VR-XXX-TYPE-00001", () => {
    expect(
      formatCustomerId({
        fullName: "Ravi Kumar",
        customerType: "B2C",
        sequence: 1,
      })
    ).toBe("VR-RAV-B2C-00001");

    expect(
      formatCustomerId({
        fullName: "Siva Telecom",
        customerType: "B2B_APPLICANT",
        sequence: 2,
      })
    ).toBe("VR-SIV-B2B-00002");
  });

  it("pads short names and maps APPROVED_B2B to B2B with 5-digit sequences", () => {
    expect(
      formatCustomerId({
        fullName: "Al",
        customerType: "APPROVED_B2B",
        sequence: 42,
      })
    ).toBe("VR-ALX-B2B-00042");

    expect(
      formatCustomerId({
        fullName: "   ",
        customerType: "B2C",
        sequence: 7,
      })
    ).toBe("VR-CUS-B2C-00007");
  });
});
