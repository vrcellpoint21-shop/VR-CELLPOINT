import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/admin-guard";
import {
  mobileBrandCreateSchema,
  mobileModelCreateSchema,
  slugify,
} from "@/lib/catalog";

export async function GET() {
  try {
    const mobileBrands = await prisma.mobileBrand.findMany({
      include: {
        models: {
          orderBy: { name: "asc" },
        },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ mobileBrands });
  } catch (error) {
    console.error("Failed to fetch mobile brands & models:", error);
    return NextResponse.json(
      { error: "Unable to load mobile brands and models." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const guard = await requireAdminSession("products.write");
  if (!guard.ok) return guard.response;

  try {
    const raw = (await request.json()) as { kind?: "brand" | "model" };

    if (raw.kind === "brand") {
      const parsed = mobileBrandCreateSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid mobile brand." },
          { status: 400 }
        );
      }

      const slug = slugify(parsed.data.name);
      const existing = await prisma.mobileBrand.findUnique({ where: { slug } });
      if (existing) {
        return NextResponse.json(
          { error: "Mobile brand already exists." },
          { status: 409 }
        );
      }

      const created = await prisma.mobileBrand.create({
        data: { name: parsed.data.name, slug },
      });
      return NextResponse.json({ mobileBrand: created }, { status: 201 });
    }

    const parsed = mobileModelCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid mobile model." },
        { status: 400 }
      );
    }

    const created = await prisma.mobileModel.create({
      data: {
        mobileBrandId: parsed.data.mobileBrandId,
        name: parsed.data.name,
        modelCode: parsed.data.modelCode || null,
      },
    });
    return NextResponse.json({ mobileModel: created }, { status: 201 });
  } catch (error) {
    console.error("Failed to create mobile brand/model:", error);
    return NextResponse.json(
      { error: "Unable to create mobile brand or model." },
      { status: 500 }
    );
  }
}
