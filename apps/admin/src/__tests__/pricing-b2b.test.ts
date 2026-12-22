import { describe, expect, it } from "vitest";
import { validatePricingUpdate } from "../features/catalog/services/pricing";
import {
  formatB2BStatusLabel,
  resolveCustomerTypeForB2BStatus,
} from "../features/customers/services/b2b";

describe("Admin Pricing Helpers", () => {
  it("rejects negative or inverted wholesale pricing", () => {
    expect(validatePricingUpdate({ retailPrice: 0, wholesalePrice: 100 }).valid).toBe(
      false
    );
    expect(validatePricingUpdate({ retailPrice: 500, wholesalePrice: 600 }).valid).toBe(
      false
    );
    expect(validatePricingUpdate({ retailPrice: 500, wholesalePrice: 400 }).valid).toBe(
      true
    );
  });
});

describe("Admin B2B Review Helpers", () => {
  it("maps B2B review status to CustomerType securely", () => {
    expect(resolveCustomerTypeForB2BStatus("APPROVED")).toBe("APPROVED_B2B");
    expect(resolveCustomerTypeForB2BStatus("REJECTED")).toBe("REJECTED_B2B");
    expect(resolveCustomerTypeForB2BStatus("PENDING")).toBe("B2B_APPLICANT");
    expect(resolveCustomerTypeForB2BStatus("ADDITIONAL_DOCUMENTS_REQUIRED")).toBe(
      "B2B_APPLICANT"
    );
  });

  it("formats B2B status labels", () => {
    expect(formatB2BStatusLabel("APPROVED")).toBe("Approved");
    expect(formatB2BStatusLabel("ADDITIONAL_DOCUMENTS_REQUIRED")).toBe(
      "Docs Required"
    );
  });
});
