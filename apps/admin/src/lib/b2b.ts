import type { B2BApplicationStatus, CustomerType } from "@prisma/client";

export interface B2BDocumentSummary {
  id: string;
  documentType: string;
  fileName: string;
  fileUrl: string;
}

export interface B2BApplicationRow {
  id: string;
  customerId: string;
  businessName: string;
  ownerName: string;
  contactNumber: string;
  email: string;
  businessType: string;
  gstNumber: string | null;
  panNumber: string | null;
  businessAddress: string;
  status: B2BApplicationStatus;
  reviewNotes: string | null;
  createdAt: string;
  documents: B2BDocumentSummary[];
}

export interface B2BApplicationsPayload {
  counts: {
    pending: number;
    underReview: number;
    approved: number;
    rejected: number;
    docsRequired: number;
  };
  applications: B2BApplicationRow[];
}

/**
 * Maps an admin B2B review decision to the resulting CustomerType.
 */
export function resolveCustomerTypeForB2BStatus(
  status: B2BApplicationStatus
): CustomerType {
  if (status === "APPROVED") return "APPROVED_B2B";
  if (status === "REJECTED") return "REJECTED_B2B";
  return "B2B_APPLICANT";
}

export function formatB2BStatusLabel(status: B2BApplicationStatus): string {
  switch (status) {
    case "PENDING":
      return "Pending";
    case "UNDER_REVIEW":
      return "Under Review";
    case "APPROVED":
      return "Approved";
    case "REJECTED":
      return "Rejected";
    case "ADDITIONAL_DOCUMENTS_REQUIRED":
      return "Docs Required";
  }
}
