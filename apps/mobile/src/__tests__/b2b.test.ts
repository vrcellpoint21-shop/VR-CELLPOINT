import { describe, expect, it } from "vitest";
import {
  validateB2BRegistration,
  validateGSTIN,
  validatePAN,
} from "../features/b2b/services/b2b";

describe("Mobile B2B Registration Validation", () => {
  it("validates GSTIN and PAN formats", () => {
    expect(validateGSTIN("27AABCU9603R1ZM")).toBe(true);
    expect(validateGSTIN("INVALID")).toBe(false);
    expect(validatePAN("AABCU9603R")).toBe(true);
    expect(validatePAN("12345")).toBe(false);
  });

  it("validates complete B2B registration payload", () => {
    const validForm = {
      businessName: "Apex Mobile Care",
      ownerName: "Vikram Rao",
      contactNumber: "9876543210",
      email: "apex@example.com",
      businessType: "Mobile Repair Centre" as const,
      gstNumber: "27AABCU9603R1ZM",
      panNumber: "AABCU9603R",
      businessAddress: "Shop 12, MG Road, Pune 411001",
      documents: [
        {
          documentType: "GST_CERTIFICATE" as const,
          fileName: "GST_Certificate.pdf",
          fileSizeLabel: "1.2 MB",
        },
      ],
    };

    expect(validateB2BRegistration(validForm).valid).toBe(true);
    expect(
      validateB2BRegistration({ ...validForm, documents: [] }).valid
    ).toBe(false);
    expect(
      validateB2BRegistration({ ...validForm, gstNumber: "BADGST" }).valid
    ).toBe(false);
  });
});
