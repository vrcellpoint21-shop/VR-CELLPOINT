import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true, parentId: null },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        children: {
          where: { isActive: true },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          select: { id: true, name: true, imageUrl: true },
        },
        subcategories: {
          where: { isActive: true },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          select: { id: true, name: true, imageUrl: true },
        },
      },
    });

    return NextResponse.json({
      categories: categories.map((cat) => {
        const seen = new Set<string>();
        const mergedSubs: Array<{
          id: string;
          name: string;
          imageUrl: string | null;
          isCategoryNode: boolean;
        }> = [];

        for (const child of cat.children) {
          const key = child.name.trim().toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          mergedSubs.push({
            id: child.id,
            name: child.name,
            imageUrl: child.imageUrl ?? null,
            isCategoryNode: true,
          });
        }

        for (const sub of cat.subcategories) {
          const key = sub.name.trim().toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          mergedSubs.push({
            id: sub.id,
            name: sub.name,
            imageUrl: sub.imageUrl ?? null,
            isCategoryNode: false,
          });
        }

        return {
          id: cat.id,
          name: cat.name,
          imageUrl: cat.imageUrl ?? null,
          subcategories: mergedSubs,
        };
      }),
    });
  } catch (error) {
    console.error("Mobile categories API error:", error);
    return NextResponse.json(
      { error: "Failed to load categories." },
      { status: 500 }
    );
  }
}
