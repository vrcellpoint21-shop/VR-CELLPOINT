import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { DEFAULT_APP_SETTINGS } from "@/shared/config/settings";

export async function GET() {
  try {
    const record = await prisma.appSetting.findUnique({
      where: { key: "platform_config" },
      select: { value: true },
    });

    const raw =
      record?.value && typeof record.value === "object"
        ? (record.value as Record<string, unknown>)
        : {};

    const returnPolicyTerms =
      typeof raw.returnPolicyTerms === "string" && raw.returnPolicyTerms.trim()
        ? raw.returnPolicyTerms.trim()
        : DEFAULT_APP_SETTINGS.returnPolicyTerms;

    return NextResponse.json({
      returnPolicyTerms,
    });
  } catch (error) {
    console.error("Failed to fetch mobile policies:", error);
    return NextResponse.json({
      returnPolicyTerms: DEFAULT_APP_SETTINGS.returnPolicyTerms,
    });
  }
}
