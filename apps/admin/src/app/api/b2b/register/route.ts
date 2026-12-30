import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import {
  hashPassword,
  signCustomerAccessToken,
  signCustomerRefreshToken,
  verifyCustomerToken,
} from "@/shared/security/auth-security";
import { verifyOtpChallenge } from "@/shared/security/otp";
import {
  isKycS3Enabled,
  uploadKycFileToS3,
} from "@/shared/media/s3-category-storage";
import { generateUniqueCustomerId } from "@/shared/utils/customer-id";

const DATA_URL_MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

async function persistKycDocumentToS3(
  fileUrl: string | undefined,
  fileName: string
): Promise<string | undefined> {
  if (!fileUrl || !fileUrl.startsWith("data:") || !isKycS3Enabled("kyc")) {
    return fileUrl;
  }
  const match = /^data:([^;]+);base64,(.+)$/.exec(fileUrl);
  if (!match) return fileUrl;
  const contentType = match[1].toLowerCase();
  const base64Body = match[2];
  const extFromName = fileName.split(".").pop()?.toLowerCase();
  const ext = DATA_URL_MIME_EXT[contentType] ?? extFromName ?? "jpg";
  const buffer = Buffer.from(base64Body, "base64");
  if (buffer.length === 0) return fileUrl;
  const uploaded = await uploadKycFileToS3({
    buffer,
    contentType,
    ext,
    preset: "kyc",
  });
  return uploaded.url;
}

const b2bRegisterBodySchema = z.object({
  businessName: z.string().trim().min(2),
  ownerName: z.string().trim().min(2),
  contactNumber: z.string().trim().regex(/^\d{10}$/),
  email: z.string().trim().email().toLowerCase().optional().or(z.literal("")),
  password: z.string().min(6, "Password must be at least 6 characters").optional(),
  otpVerifiedToken: z.string().min(10).optional(),
  businessType: z.string().trim().min(2),
  gstNumber: z.string().trim().nullable().optional(),
  panNumber: z.string().trim().nullable().optional(),
  businessAddress: z.string().trim().min(6),
  googleMapLink: z.string().trim().optional().nullable(),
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
    const resolvedEmail = input.email?.trim()
      ? input.email.trim().toLowerCase()
      : null;

    if (!customerId) {
      if (!input.password || input.password.length < 6) {
        return NextResponse.json(
          { error: "Password must be at least 6 characters." },
          { status: 400 }
        );
      }
      if (!input.otpVerifiedToken) {
        return NextResponse.json(
          { error: "Mobile number OTP verification is required." },
          { status: 400 }
        );
      }
      const otpOk = await verifyOtpChallenge(
        input.otpVerifiedToken,
        input.contactNumber,
        "VERIFIED",
        "register_verified"
      );
      if (!otpOk) {
        return NextResponse.json(
          {
            error:
              "Mobile number OTP verification is invalid or expired. Please verify OTP again.",
          },
          { status: 400 }
        );
      }

      const existingCustomer = await prisma.customer.findFirst({
        where: {
          OR: [
            { mobileNumber: input.contactNumber },
            ...(resolvedEmail ? [{ email: resolvedEmail }] : []),
          ],
        },
        select: { id: true },
      });
      if (existingCustomer) {
        return NextResponse.json(
          {
            error:
              "An account with this mobile number or email already exists. Please sign in first to submit a B2B application.",
          },
          { status: 409 }
        );
      }
    }

    const preparedDocuments = await Promise.all(
      input.documents.map(async (doc) => ({
        ...doc,
        fileUrl: await persistKycDocumentToS3(doc.fileUrl, doc.fileName),
      }))
    );

    const result = await prisma.$transaction(async (tx) => {
      let customerRecord: {
        id: string;
        fullName: string;
        email: string | null;
        mobileNumber: string;
        customerType: "B2C" | "B2B_APPLICANT" | "APPROVED_B2B" | "REJECTED_B2B" | "SUSPENDED";
      } | null = null;

      if (!customerId) {
        const passwordHash = await hashPassword(input.password!);
        const generatedId = await generateUniqueCustomerId(
          tx,
          "B2B_APPLICANT",
          input.ownerName
        );
        customerRecord = await tx.customer.create({
          data: {
            id: generatedId,
            fullName: input.ownerName,
            email: resolvedEmail,
            mobileNumber: input.contactNumber,
            passwordHash,
            customerType: "B2B_APPLICANT",
            isMobileVerified: true,
          },
          select: {
            id: true,
            fullName: true,
            email: true,
            mobileNumber: true,
            customerType: true,
          },
        });
        customerId = customerRecord.id;
      } else {
        const current = await tx.customer.findUnique({
          where: { id: customerId },
          select: {
            id: true,
            fullName: true,
            email: true,
            mobileNumber: true,
            customerType: true,
          },
        });
        if (current && current.customerType === "B2C") {
          customerRecord = await tx.customer.update({
            where: { id: customerId },
            data: { customerType: "B2B_APPLICANT" },
            select: {
              id: true,
              fullName: true,
              email: true,
              mobileNumber: true,
              customerType: true,
            },
          });
        } else {
          customerRecord = current;
        }
      }

      const combinedAddress = input.googleMapLink
        ? `${input.businessAddress}\nGoogle Maps: ${input.googleMapLink}`
        : input.businessAddress;

      const app = await tx.b2BApplication.upsert({
        where: { customerId },
        update: {
          businessName: input.businessName,
          ownerName: input.ownerName,
          contactNumber: input.contactNumber,
          email: resolvedEmail ?? "",
          businessType: input.businessType,
          gstNumber: input.gstNumber ?? null,
          panNumber: input.panNumber ?? null,
          businessAddress: combinedAddress,
          status: "PENDING",
        },
        create: {
          customerId: customerId!,
          businessName: input.businessName,
          ownerName: input.ownerName,
          contactNumber: input.contactNumber,
          email: resolvedEmail ?? "",
          businessType: input.businessType,
          gstNumber: input.gstNumber ?? null,
          panNumber: input.panNumber ?? null,
          businessAddress: combinedAddress,
          status: "PENDING",
        },
      });

      if (preparedDocuments.length > 0) {
        await tx.b2BDocument.deleteMany({
          where: { applicationId: app.id },
        });
        await tx.b2BDocument.createMany({
          data: preparedDocuments.map((doc) => ({
            applicationId: app.id,
            documentType: doc.documentType,
            fileName: doc.fileName,
            fileUrl: doc.fileUrl ?? `/uploads/b2b/${app.id}/${doc.fileName}`,
          })),
        });
      }

      return { app, customerRecord };
    });

    const tokens =
      result.customerRecord
        ? await Promise.all([
            signCustomerAccessToken({
              sub: result.customerRecord.id,
              email: result.customerRecord.email ?? "",
              customerType: result.customerRecord.customerType,
            }),
            signCustomerRefreshToken({
              sub: result.customerRecord.id,
              email: result.customerRecord.email ?? "",
              customerType: result.customerRecord.customerType,
            }),
          ])
        : null;

    return NextResponse.json(
      {
        id: result.app.id,
        status: result.app.status,
        businessName: result.app.businessName,
        ...(tokens && result.customerRecord
          ? {
              accessToken: tokens[0],
              refreshToken: tokens[1],
              user: {
                id: result.customerRecord.id,
                fullName: result.customerRecord.fullName,
                email: result.customerRecord.email ?? "",
                mobileNumber: result.customerRecord.mobileNumber,
                customerType: result.customerRecord.customerType,
                businessName: result.app.businessName,
              },
            }
          : {}),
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
