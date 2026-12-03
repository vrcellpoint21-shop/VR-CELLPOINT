import { NextResponse } from "next/server";
import { createEmptyDashboardData } from "@/lib/dashboard";

export async function GET() {
  // Day 2 will connect PostgreSQL + Prisma queries here.
  // Returns a clean zeroed database-ready structure without hardcoded mock records.
  const data = {
    ...createEmptyDashboardData(),
    updatedAt: new Date().toISOString(),
  };
  return NextResponse.json(data, { status: 200 });
}
