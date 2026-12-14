import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { verifyCustomerToken } from "@/shared/security/auth-security";

const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(1000),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const reviews = await prisma.productReview.findMany({
      where: { productId: id },
      include: {
        customer: { select: { fullName: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? Number(
            (
              reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
            ).toFixed(1)
          )
        : 0;

    return NextResponse.json({
      averageRating,
      totalReviews,
      reviews: reviews.map((r) => ({
        id: r.id,
        userName: r.customer.fullName,
        rating: r.rating,
        date: r.createdAt.toISOString().slice(0, 10),
        comment: r.comment,
        verified: r.verified,
      })),
    });
  } catch (error) {
    console.error("Failed to fetch product reviews:", error);
    return NextResponse.json(
      { error: "Unable to load product reviews." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const verified = await verifyCustomerToken(token, "access");
    if (!verified) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const { id: productId } = await context.params;
    const raw = await request.json();
    const parsed = createReviewSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Rating (1-5) and a comment (at least 3 chars) are required." },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const purchased = await prisma.orderItem.findFirst({
      where: {
        productId,
        order: {
          customerId: verified.sub,
          status: { not: "CANCELLED" },
        },
      },
      select: { id: true },
    });

    const review = await prisma.productReview.upsert({
      where: {
        productId_customerId: {
          productId,
          customerId: verified.sub,
        },
      },
      update: {
        rating: parsed.data.rating,
        comment: parsed.data.comment,
        verified: Boolean(purchased),
      },
      create: {
        productId,
        customerId: verified.sub,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
        verified: Boolean(purchased),
      },
      include: {
        customer: { select: { fullName: true } },
      },
    });

    return NextResponse.json({
      review: {
        id: review.id,
        userName: review.customer.fullName,
        rating: review.rating,
        date: review.createdAt.toISOString().slice(0, 10),
        comment: review.comment,
        verified: review.verified,
      },
    });
  } catch (error) {
    console.error("Failed to save product review:", error);
    return NextResponse.json(
      { error: "Unable to submit review." },
      { status: 500 }
    );
  }
}
