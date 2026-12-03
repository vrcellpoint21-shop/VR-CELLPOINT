import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const roles = await prisma.role.findMany({
      include: {
        permissions: {
          include: { permission: { select: { code: true, module: true } } },
        },
        _count: { select: { adminUsers: true } },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({
      roles: roles.map((r) => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        description: r.description,
        adminCount: r._count.adminUsers,
        permissions: r.permissions.map((p) => p.permission.code),
      })),
    });
  } catch (error) {
    console.error("Failed to fetch roles:", error);
    return NextResponse.json(
      { error: "Unable to load roles." },
      { status: 500 }
    );
  }
}
