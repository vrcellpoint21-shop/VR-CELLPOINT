import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyCustomerToken } from "@/lib/auth-security";

const b2bRegisterBodySchema = z.object({
  businessName: z.string().trim().min(2),
  ownerName: z.string().trim().min(2),
  contactNumber: z.string().trim().regex(/^\d{10}$/),
  email: z.string().trim().email().toLowerCase(),
  businessType: z.string().trim().min(2),
  gstNumber: z.string().trim().nullable().optional(),
  panNumber: z.string().trim().nullable().optional(),
  businessAddress: z.string().trim().min(6),
  documents: z
    .array(
      z.object({
        documentType: z.string().trim().min(2),
        fileName: z.string().trim().min(1),
        fileUrl: z.string().trim().optional(),
      })
    )
    .default([]),
});

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7)
      : null;

    let customerId: string | null = null;
    if (bearerToken) {
      const verified = await verifyCustomerToken(bearerToken, "access");
      if (!verified) {
        return NextResponse.json(
          { error: "Invalid or expired access token." },
          { status: 401 }
        );
      }
      customerId = verified.sub;
    }

    const raw = await request.json();
    const parsed = b2bRegisterBodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid B2B payload." },
        { status: 400 }
      );
    }

    const input = parsed.data;

    const application = await prisma.$transaction(async (tx) => {
      if (!customerId) {
        const existingCustomer = await tx.customer.findFirst({
          where: {
            OR: [
              { mobileNumber: input.contactNumber },
              { email: input.email },
            ],
          },
          select: { id: true },
        });
        if (existingCustomer) {
          customerId = existingCustomer.id;
          await tx.customer.update({
            where: { id: customerId },
            data: { customerType: "B2B_APPLICANT", isMobileVerified: true },
          });
        } else {
          const passwordHash = await hashPassword(crypto.randomUUID());
          const createdCustomer = await tx.customer.create({
            data: {
              fullName: input.ownerName,
              email: input.email,
              mobileNumber: input.contactNumber,
              passwordHash,
              customerType: "B2B_APPLICANT",
              isMobileVerified: true,
            },
            select: { id: true },
          });
          customerId = createdCustomer.id;
        }
      } else {
        await tx.customer.update({
          where: { id: customerId },
          data: { customerType: "B2B_APPLICANT" },
        });
      }

      const app = await tx.b2BApplication.upsert({
        where: { customerId },
        update: {
          businessName: input.businessName,
          ownerName: input.ownerName,
          contactNumber: input.contactNumber,
          email: input.email,
          businessType: input.businessType,
          gstNumber: input.gstNumber ?? null,
          panNumber: input.panNumber ?? null,
          businessAddress: input.businessAddress,
          status: "PENDING",
        },
        create: {
          customerId: customerId!,
          businessName: input.businessName,
          ownerName: input.ownerName,
          contactNumber: input.contactNumber,
          email: input.email,
          businessType: input.businessType,
          gstNumber: input.gstNumber ?? null,
          panNumber: input.panNumber ?? null,
          businessAddress: input.businessAddress,
          status: "PENDING",
        },
      });

      if (input.documents.length > 0) {
        await tx.b2BDocument.deleteMany({
          where: { applicationId: app.id },
        });
        await tx.b2BDocument.createMany({
          data: input.documents.map((doc) => ({
            applicationId: app.id,
            documentType: doc.documentType,
            fileName: doc.fileName,
            fileUrl: doc.fileUrl ?? `/uploads/b2b/${app.id}/${doc.fileName}`,
          })),
        });
      }

      return app;
    });

    return NextResponse.json(
      {
        id: application.id,
        status: application.status,
        businessName: application.businessName,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("B2B registration API error:", error);
    return NextResponse.json(
      { error: "Unable to submit B2B application." },
      { status: 500 }
    );
  }
}
