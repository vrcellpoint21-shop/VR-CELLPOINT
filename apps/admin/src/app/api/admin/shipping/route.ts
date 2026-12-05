import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/admin-guard";

const SHIPPING_KEY = "shipping_config";

export interface CourierPartner {
  id: string;
  name: string;
  description: string;
  avgTransit: string;
  rateLabel: string;
  rateValue: string;
  active: boolean;
}

export interface ShippingConfig {
  couriers: CourierPartner[];
  rules: {
    cutoffTime: string;
    b2cFreeShippingAbove: string;
    b2bFreeFreightAbove: string;
  };
}

const DEFAULT_SHIPPING_CONFIG: ShippingConfig = {
  couriers: [
    {
      id: "bluedart-air",
      name: "BlueDart Air Express",
      description:
        "Priority air freight for fragile OLED displays & B2B urgent orders.",
      avgTransit: "1–2 Days",
      rateLabel: "Base Rate",
      rateValue: "₹95 / 500g",
      active: true,
    },
    {
      id: "delhivery-surface",
      name: "Delhivery Surface",
      description:
        "Pan-India surface network for B2B bulk cartons & lithium batteries.",
      avgTransit: "3–5 Days",
      rateLabel: "Base Rate",
      rateValue: "₹55 / 500g",
      active: true,
    },
    {
      id: "ecom-cod",
      name: "Ecom Express COD",
      description:
        "Cash-on-delivery coverage across 18,400+ retail pincodes.",
      avgTransit: "2–4 Days",
      rateLabel: "COD Fee",
      rateValue: "₹35 flat",
      active: true,
    },
  ],
  rules: {
    cutoffTime: "04:30 PM IST",
    b2cFreeShippingAbove: "₹1,499",
    b2bFreeFreightAbove: "₹15,000",
  },
};

const shippingConfigSchema = z.object({
  couriers: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().trim().min(2),
      description: z.string().trim().min(2),
      avgTransit: z.string().trim().min(1),
      rateLabel: z.string().trim().min(1),
      rateValue: z.string().trim().min(1),
      active: z.boolean(),
    })
  ),
  rules: z.object({
    cutoffTime: z.string().trim().min(2),
    b2cFreeShippingAbove: z.string().trim().min(1),
    b2bFreeFreightAbove: z.string().trim().min(1),
  }),
});

export async function GET() {
  try {
    const record = await prisma.appSetting.findUnique({
      where: { key: SHIPPING_KEY },
    });
    const config = record?.value
      ? (record.value as unknown as ShippingConfig)
      : DEFAULT_SHIPPING_CONFIG;
    return NextResponse.json({ config });
  } catch (error) {
    console.error("Failed to load shipping config:", error);
    return NextResponse.json(
      { error: "Unable to load shipping configuration." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const guard = await requireAdminSession("settings.write");
    if (!guard.ok) return guard.response;

    const raw = await request.json();
    const parsed = shippingConfigSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid shipping config." },
        { status: 400 }
      );
    }

    const jsonValue = parsed.data as unknown as Prisma.InputJsonValue;

    await prisma.$transaction(async (tx) => {
      await tx.appSetting.upsert({
        where: { key: SHIPPING_KEY },
        update: { value: jsonValue },
        create: { key: SHIPPING_KEY, value: jsonValue },
      });
      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: guard.session.sub,
          action: "SHIPPING_CONFIG_UPDATED",
          entityType: "AppSetting",
          entityId: SHIPPING_KEY,
        },
      });
    });

    return NextResponse.json({ config: parsed.data });
  } catch (error) {
    console.error("Failed to save shipping config:", error);
    return NextResponse.json(
      { error: "Unable to save shipping configuration." },
      { status: 500 }
    );
  }
}
