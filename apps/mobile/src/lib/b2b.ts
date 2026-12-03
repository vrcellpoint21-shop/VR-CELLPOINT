export type B2BApplicationStatus =
  | "PENDING"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "ADDITIONAL_DOCUMENTS_REQUIRED";

export type B2BBusinessCategory =
  | "Mobile Repair Centre"
  | "Spare Parts Retailer"
  | "Multi-Brand Service Hub";

export interface B2BUploadedDoc {
  documentType: "GST_CERTIFICATE" | "SHOP_LICENSE";
  fileName: string;
  fileSizeLabel: string;
}

export interface B2BRegistrationForm {
  businessName: string;
  ownerName: string;
  contactNumber: string;
  email: string;
  businessType: B2BBusinessCategory;
  gstNumber: string;
  panNumber: string;
  businessAddress: string;
  documents: B2BUploadedDoc[];
}

export interface B2BApplicationSummary {
  referenceCode: string;
  businessName: string;
  status: B2BApplicationStatus;
  reviewNotes?: string;
}

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const MOBILE_REGEX = /^\d{10}$/;

export function validateGSTIN(gstin: string): boolean {
  return GSTIN_REGEX.test(gstin.trim().toUpperCase());
}

export function validatePAN(pan: string): boolean {
  return PAN_REGEX.test(pan.trim().toUpperCase());
}

export function validateB2BRegistration(form: B2BRegistrationForm): {
  valid: boolean;
  error?: string;
} {
  if (!form.businessName.trim() || form.businessName.trim().length < 2) {
    return { valid: false, error: "Enter your registered business or shop name." };
  }
  if (!form.ownerName.trim()) {
    return { valid: false, error: "Enter the business owner's full name." };
  }
  const digits = form.contactNumber.replace(/[\s\-+]/g, "");
  if (!MOBILE_REGEX.test(digits)) {
    return { valid: false, error: "Enter a valid 10-digit business contact number." };
  }
  if (!form.businessAddress.trim() || form.businessAddress.trim().length < 6) {
    return { valid: false, error: "Enter your full business address." };
  }
  if (form.gstNumber.trim() && !validateGSTIN(form.gstNumber)) {
    return { valid: false, error: "Enter a valid 15-character GSTIN (e.g. 27AABCU9603R1ZM)." };
  }
  if (form.panNumber.trim() && !validatePAN(form.panNumber)) {
    return { valid: false, error: "Enter a valid 10-character PAN (e.g. AABCU9603R)." };
  }
  if (form.documents.length === 0) {
    return { valid: false, error: "Attach at least one business verification document." };
  }
  return { valid: true };
}
