export type CustomerType =
  | "B2C"
  | "B2B_APPLICANT"
  | "APPROVED_B2B"
  | "REJECTED_B2B"
  | "SUSPENDED";

export interface MobileUser {
  id: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  customerType: CustomerType;
  businessName?: string;
}

export interface LoginValidationResult {
  valid: boolean;
  error?: string;
  normalizedIdentifier?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^\d{10}$/;
const OTP_REGEX = /^\d{6}$/;

export function validateMobileNumber(mobile: string): {
  valid: boolean;
  normalized?: string;
  error?: string;
} {
  const digits = mobile.replace(/[\s\-+]/g, "");
  if (!MOBILE_REGEX.test(digits)) {
    return { valid: false, error: "Enter a valid 10-digit mobile number." };
  }
  return { valid: true, normalized: digits };
}

export function validateOtpCode(otp: string): {
  valid: boolean;
  normalized?: string;
  error?: string;
} {
  const digits = otp.trim();
  if (!OTP_REGEX.test(digits)) {
    return { valid: false, error: "Enter the 6-digit OTP." };
  }
  return { valid: true, normalized: digits };
}

/**
 * Validates customer login input (email or 10-digit mobile number + password).
 */
export function validateLoginInput(
  identifier: string,
  password: string
): LoginValidationResult {
  const trimmed = identifier.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: "Please enter your email address or 10-digit mobile number.",
    };
  }

  const digitsOnly = trimmed.replace(/[\s\-+]/g, "");
  const isEmail = EMAIL_REGEX.test(trimmed);
  const isMobile = MOBILE_REGEX.test(digitsOnly);

  if (!isEmail && !isMobile) {
    return {
      valid: false,
      error: "Enter a valid email address or 10-digit mobile number.",
    };
  }

  if (!password || password.length < 6) {
    return {
      valid: false,
      error: "Password must be at least 6 characters.",
    };
  }

  return {
    valid: true,
    normalizedIdentifier: isEmail ? trimmed.toLowerCase() : digitsOnly,
  };
}

/**
 * PRD §2.3 & §19: Wholesale prices must NEVER be accessible to unapproved customers.
 */
export function canViewWholesalePrice(customerType: CustomerType): boolean {
  return customerType === "APPROVED_B2B";
}

/**
 * Returns the server-verified pricing tier label for UI display.
 */
export function getTierLabel(customerType: CustomerType): {
  label: string;
  isWholesale: boolean;
} {
  if (canViewWholesalePrice(customerType)) {
    return { label: "B2B Wholesale", isWholesale: true };
  }
  if (customerType === "B2B_APPLICANT") {
    return { label: "B2B Pending (Retail)", isWholesale: false };
  }
  if (customerType === "SUSPENDED") {
    return { label: "Account Suspended", isWholesale: false };
  }
  return { label: "B2C Retail", isWholesale: false };
}
