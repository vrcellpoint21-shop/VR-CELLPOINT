import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import type { B2BApplicationsPayload } from "@/features/customers/services/b2b";

export async function GET() {
  const guard = await requireAdminSession("b2b.read");
  if (!guard.ok) return guard.response;

  try {
    const applications = await prisma.b2BApplication.findMany({
      include: {
        documents: {
          select: {
            id: true,
            documentType: true,
            fileName: true,
            fileUrl: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    const payload: B2BApplicationsPayload = {
      counts: {
        pending: applications.filter((a) => a.status === "PENDING").length,
        underReview: applications.filter((a) => a.status === "UNDER_REVIEW").length,
        approved: applications.filter((a) => a.status === "APPROVED").length,
        rejected: applications.filter((a) => a.status === "REJECTED").length,
        docsRequired: applications.filter(
          (a) => a.status === "ADDITIONAL_DOCUMENTS_REQUIRED"
        ).length,
      },
      applications: applications.map((a) => ({
        id: a.id,
        customerId: a.customerId,
        businessName: a.businessName,
        ownerName: a.ownerName,
        contactNumber: a.contactNumber,
        email: a.email,
        businessType: a.businessType,
        gstNumber: a.gstNumber,
        panNumber: a.panNumber,
        businessAddress: a.businessAddress,
        status: a.status,
        reviewNotes: a.reviewNotes,
        createdAt: a.createdAt.toISOString(),
        documents: a.documents,
      })),
    };

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Failed to load B2B applications:", error);
    return NextResponse.json(
      { error: "Unable to load B2B applications." },
      { status: 500 }
    );
  }
}
