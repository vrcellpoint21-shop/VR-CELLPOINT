import { NextResponse } from "next/server";
import type { B2BApplicationStatus } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";
import { resolveCustomerTypeForB2BStatus } from "@/features/customers/services/b2b";

const ALLOWED_DECISIONS: B2BApplicationStatus[] = [
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "ADDITIONAL_DOCUMENTS_REQUIRED",
];

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireAdminSession("b2b.review");
    if (!guard.ok) return guard.response;

    const { id } = await context.params;
    const body = (await request.json()) as {
      status?: B2BApplicationStatus;
      reviewNotes?: string;
    };

    if (!body.status || !ALLOWED_DECISIONS.includes(body.status)) {
      return NextResponse.json(
        { error: "Invalid B2B review status." },
        { status: 400 }
      );
    }

    const nextCustomerType = resolveCustomerTypeForB2BStatus(body.status);

    const updated = await prisma.$transaction(async (tx) => {
      const app = await tx.b2BApplication.update({
        where: { id },
        data: {
          status: body.status,
          reviewNotes: body.reviewNotes ?? null,
          reviewedAt: new Date(),
        },
      });

      await tx.customer.update({
        where: { id: app.customerId },
        data: { customerType: nextCustomerType },
      });

      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: guard.session.sub,
          action: `B2B_APPLICATION_${body.status}`,
          entityType: "B2BApplication",
          entityId: app.id,
          metadata: {
            customerId: app.customerId,
            nextCustomerType,
            reviewNotes: body.reviewNotes ?? null,
          },
        },
      });

      return app;
    });

    return NextResponse.json({
      id: updated.id,
      status: updated.status,
      customerType: nextCustomerType,
    });
  } catch (error) {
    console.error("Failed to review B2B application:", error);
    return NextResponse.json(
      { error: "Unable to update B2B application." },
      { status: 500 }
    );
  }
}
