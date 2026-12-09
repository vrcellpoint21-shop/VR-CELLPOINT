import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import {
  hashPassword,
  signCustomerAccessToken,
  signCustomerRefreshToken,
} from "@/shared/security/auth-security";
import { customerRegisterSchema } from "@/shared/security/auth-validation";

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = customerRegisterSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid registration data.",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const resolvedEmail = input.email?.trim()
      ? input.email.trim().toLowerCase()
      : null;
    if (input.accountType === "B2B" && !input.b2bDetails) {
      return NextResponse.json(
        { error: "Business details are required for B2B registration." },
        { status: 400 }
      );
    }

    const existing = await prisma.customer.findFirst({
      where: {
        OR: [
          ...(resolvedEmail ? [{ email: resolvedEmail }] : []),
          { mobileNumber: input.mobileNumber },
        ],
      },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email or mobile number already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(
      input.password ?? crypto.randomUUID()
    );
    const initialCustomerType =
      input.accountType === "B2B" ? "B2B_APPLICANT" : "B2C";

    const customer = await prisma.$transaction(async (tx) => {
      const created = await tx.customer.create({
        data: {
          fullName: input.fullName,
          email: resolvedEmail,
          mobileNumber: input.mobileNumber,
          passwordHash,
          customerType: initialCustomerType,
        },
      });

      if (input.addressDetails) {
        await tx.customerAddress.create({
          data: {
            customerId: created.id,
            label: "Home",
            recipientName: input.fullName,
            phone: input.mobileNumber,
            line1: input.addressDetails.line1,
            line2: input.addressDetails.district || null,
            city: input.addressDetails.city,
            state: input.addressDetails.state,
            postalCode: input.addressDetails.postalCode,
            isDefault: true,
          },
        });
      }

      if (input.accountType === "B2B" && input.b2bDetails) {
        await tx.b2BApplication.create({
          data: {
            customerId: created.id,
            businessName: input.b2bDetails.businessName,
            ownerName: input.b2bDetails.ownerName,
            contactNumber: input.b2bDetails.contactNumber,
            email: input.b2bDetails.email,
            businessType: input.b2bDetails.businessType,
            gstNumber: input.b2bDetails.gstNumber ?? null,
            panNumber: input.b2bDetails.panNumber ?? null,
            businessAddress: input.b2bDetails.businessAddress,
            status: "PENDING",
          },
        });
      }

      return created;
    });

    const [accessToken, refreshToken] = await Promise.all([
      signCustomerAccessToken({
        sub: customer.id,
        email: customer.email ?? "",
        customerType: customer.customerType,
      }),
      signCustomerRefreshToken({
        sub: customer.id,
        email: customer.email ?? "",
        customerType: customer.customerType,
      }),
    ]);

    return NextResponse.json(
      {
        accessToken,
        refreshToken,
        user: {
          id: customer.id,
          fullName: customer.fullName,
          email: customer.email ?? "",
          mobileNumber: customer.mobileNumber,
          customerType: customer.customerType,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Customer registration error:", error);
    return NextResponse.json(
      { error: "Unable to complete registration." },
      { status: 500 }
    );
  }
}
