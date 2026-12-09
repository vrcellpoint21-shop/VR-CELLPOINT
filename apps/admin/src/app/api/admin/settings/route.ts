import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { requireStrictAdminSession } from "@/shared/security/admin-guard";
import {
  DEFAULT_APP_SETTINGS,
  appSettingsSchema,
} from "@/shared/config/settings";

const SETTINGS_KEY = "platform_config";

export async function GET() {
  try {
    const guard = await requireStrictAdminSession("settings.read");
    if (!guard.ok) return guard.response;

    const record = await prisma.appSetting.findUnique({
      where: { key: SETTINGS_KEY },
    });

    const settings = record?.value
      ? { ...DEFAULT_APP_SETTINGS, ...(record.value as object) }
      : DEFAULT_APP_SETTINGS;

    return NextResponse.json({ settings });
  } catch (error) {
    console.error("Failed to fetch settings:", error);
    return NextResponse.json(
      { error: "Unable to load application settings." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const guard = await requireStrictAdminSession("settings.write");
    if (!guard.ok) return guard.response;

    const raw = await request.json();
    const parsed = appSettingsSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid settings." },
        { status: 400 }
      );
    }

    const saved = await prisma.$transaction(async (tx) => {
      const updated = await tx.appSetting.upsert({
        where: { key: SETTINGS_KEY },
        update: { value: parsed.data },
        create: { key: SETTINGS_KEY, value: parsed.data },
      });

      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: guard.session.sub,
          action: "APP_SETTINGS_UPDATED",
          entityType: "AppSetting",
          entityId: SETTINGS_KEY,
          metadata: parsed.data,
        },
      });

      return updated;
    });

    return NextResponse.json({ settings: saved.value });
  } catch (error) {
    console.error("Failed to save settings:", error);
    return NextResponse.json(
      { error: "Unable to save application settings." },
      { status: 500 }
    );
  }
}
