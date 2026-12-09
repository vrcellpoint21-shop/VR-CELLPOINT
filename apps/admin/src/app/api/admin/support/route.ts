import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { requireAdminSession } from "@/shared/security/admin-guard";

const SUPPORT_KEY = "support_tickets";

export interface SupportMessage {
  id: string;
  sender: string;
  role: "CUSTOMER" | "ADMIN" | "INTERNAL";
  body: string;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  ticketCode: string;
  title: string;
  customerName: string;
  customerType: "B2B" | "B2C";
  category: "RMA Claim" | "GST Invoice" | "High Priority" | "Resolved";
  status: "OPEN" | "RMA_APPROVED" | "RESOLVED";
  orderNumber: string;
  sku: string;
  createdAtLabel: string;
  messages: SupportMessage[];
}

const DEFAULT_TICKETS: SupportTicket[] = [
  {
    id: "tkt-4821",
    ticketCode: "#TKT-4821",
    title: "Dead touch zone on S23 Ultra OLED",
    customerName: "Apex Mobile Care",
    customerType: "B2B",
    category: "RMA Claim",
    status: "OPEN",
    orderNumber: "#VP-90412",
    sku: "VP-S23U-DSP",
    createdAtLabel: "12m ago",
    messages: [
      {
        id: "msg-1",
        sender: "Apex Mobile Care (B2B Partner)",
        role: "CUSTOMER",
        body: "We received 10 units of S23 Ultra OLED displays under Order #VP-90412. Two units show an unresponsive touch strip along the bottom edge during pre-installation bench testing. Warranty seal is intact.",
        timestamp: "Today, 11:18 AM",
      },
    ],
  },
  {
    id: "tkt-4819",
    ticketCode: "#TKT-4819",
    title: "Update GSTIN on Order #VP-90405",
    customerName: "Metro Repair Hub",
    customerType: "B2B",
    category: "GST Invoice",
    status: "OPEN",
    orderNumber: "#VP-90405",
    sku: "VP-IP15P-OLED",
    createdAtLabel: "48m ago",
    messages: [
      {
        id: "msg-2",
        sender: "Metro Repair Hub (B2B Partner)",
        role: "CUSTOMER",
        body: "Please regenerate the tax invoice for #VP-90405 with our updated Maharashtra GSTIN 27AABCM8812R1ZP before monthly GSTR-1 filing.",
        timestamp: "Today, 10:42 AM",
      },
    ],
  },
  {
    id: "tkt-4814",
    ticketCode: "#TKT-4814",
    title: "Wrong battery model shipped",
    customerName: "Rohan Verma",
    customerType: "B2C",
    category: "High Priority",
    status: "OPEN",
    orderNumber: "#VP-90398",
    sku: "VP-IP14P-BAT",
    createdAtLabel: "2h ago",
    messages: [
      {
        id: "msg-3",
        sender: "Rohan Verma (B2C)",
        role: "CUSTOMER",
        body: "Ordered iPhone 14 Pro Max battery, received standard iPhone 14 battery in the parcel. Need urgent replacement pickup.",
        timestamp: "Today, 09:30 AM",
      },
    ],
  },
  {
    id: "tkt-4809",
    ticketCode: "#TKT-4809",
    title: "Bulk courier tracking link missing",
    customerName: "Sri Sai Telecom",
    customerType: "B2B",
    category: "Resolved",
    status: "RESOLVED",
    orderNumber: "#VP-90380",
    sku: "VP-OP11-CHG",
    createdAtLabel: "4h ago",
    messages: [
      {
        id: "msg-4",
        sender: "Sri Sai Telecom (B2B Partner)",
        role: "CUSTOMER",
        body: "Unable to view BlueDart Air AWB tracking link for 40-piece carton.",
        timestamp: "Today, 07:45 AM",
      },
      {
        id: "msg-5",
        sender: "Support Team",
        role: "ADMIN",
        body: "AWB #BD77829104 synced and shared via WhatsApp & Order Details.",
        timestamp: "Today, 08:05 AM",
      },
    ],
  },
];

const createTicketSchema = z.object({
  title: z.string().trim().min(3),
  customerName: z.string().trim().min(2),
  customerType: z.enum(["B2B", "B2C"]),
  category: z.enum(["RMA Claim", "GST Invoice", "High Priority"]),
  orderNumber: z.string().trim().min(2),
  sku: z.string().trim().min(2),
  message: z.string().trim().min(3),
});

const patchTicketSchema = z.object({
  id: z.string().trim().min(1),
  action: z.enum(["REPLY", "INTERNAL_NOTE", "APPROVE_RMA", "RESOLVE"]),
  body: z.string().trim().optional(),
});

async function loadTickets(): Promise<SupportTicket[]> {
  const record = await prisma.appSetting.findUnique({
    where: { key: SUPPORT_KEY },
  });
  if (record?.value && Array.isArray(record.value)) {
    return record.value as unknown as SupportTicket[];
  }
  return DEFAULT_TICKETS;
}

export async function GET() {
  const guard = await requireAdminSession("support.read");
  if (!guard.ok) return guard.response;

  try {
    const tickets = await loadTickets();
    return NextResponse.json({ tickets });
  } catch (error) {
    console.error("Failed to fetch support tickets:", error);
    return NextResponse.json(
      { error: "Unable to load support tickets." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireAdminSession("support.write");
    if (!guard.ok) return guard.response;

    const raw = await request.json();
    const parsed = createTicketSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid ticket data." },
        { status: 400 }
      );
    }

    const existing = await loadTickets();
    const num = 4822 + existing.length;
    const newTicket: SupportTicket = {
      id: `tkt-${num}`,
      ticketCode: `#TKT-${num}`,
      title: parsed.data.title,
      customerName: parsed.data.customerName,
      customerType: parsed.data.customerType,
      category: parsed.data.category,
      status: "OPEN",
      orderNumber: parsed.data.orderNumber,
      sku: parsed.data.sku,
      createdAtLabel: "Just now",
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: `${parsed.data.customerName} (${parsed.data.customerType})`,
          role: "CUSTOMER",
          body: parsed.data.message,
          timestamp: "Just now",
        },
      ],
    };

    const nextTickets = [newTicket, ...existing];
    const jsonValue = nextTickets as unknown as Prisma.InputJsonValue;

    await prisma.$transaction(async (tx) => {
      await tx.appSetting.upsert({
        where: { key: SUPPORT_KEY },
        update: { value: jsonValue },
        create: { key: SUPPORT_KEY, value: jsonValue },
      });
      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: guard.session.sub,
          action: "SUPPORT_TICKET_CREATED",
          entityType: "SupportTicket",
          entityId: newTicket.ticketCode,
        },
      });
    });

    return NextResponse.json({ ticket: newTicket, tickets: nextTickets }, { status: 201 });
  } catch (error) {
    console.error("Failed to create support ticket:", error);
    return NextResponse.json(
      { error: "Unable to create support ticket." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const guard = await requireAdminSession("support.write");
    if (!guard.ok) return guard.response;

    const raw = await request.json();
    const parsed = patchTicketSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid ticket update." },
        { status: 400 }
      );
    }

    const existing = await loadTickets();
    const idx = existing.findIndex((t) => t.id === parsed.data.id);
    if (idx === -1) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    const target = existing[idx];
    const nowLabel = new Date().toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });

    let updated: SupportTicket = { ...target, messages: [...target.messages] };

    if (parsed.data.action === "APPROVE_RMA") {
      updated = {
        ...updated,
        status: "RMA_APPROVED",
        category: "Resolved",
        messages: [
          ...updated.messages,
          {
            id: `msg-${Date.now()}`,
            sender: "Admin RMA Desk",
            role: "ADMIN",
            body: "RMA Replacement Approved. Reverse pickup AWB generated and replacement unit queued for dispatch.",
            timestamp: `Today, ${nowLabel}`,
          },
        ],
      };
    } else if (parsed.data.action === "RESOLVE") {
      updated = {
        ...updated,
        status: "RESOLVED",
        category: "Resolved",
      };
    } else if (parsed.data.body && parsed.data.body.trim().length > 0) {
      updated.messages.push({
        id: `msg-${Date.now()}`,
        sender:
          parsed.data.action === "INTERNAL_NOTE" ? "Internal Note" : "Admin Support",
        role: parsed.data.action === "INTERNAL_NOTE" ? "INTERNAL" : "ADMIN",
        body: parsed.data.body.trim(),
        timestamp: `Today, ${nowLabel}`,
      });
    }

    const nextTickets = existing.map((t, i) => (i === idx ? updated : t));
    const jsonValue = nextTickets as unknown as Prisma.InputJsonValue;

    await prisma.$transaction(async (tx) => {
      await tx.appSetting.upsert({
        where: { key: SUPPORT_KEY },
        update: { value: jsonValue },
        create: { key: SUPPORT_KEY, value: jsonValue },
      });
      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: guard.session.sub,
          action: `SUPPORT_${parsed.data.action}`,
          entityType: "SupportTicket",
          entityId: updated.ticketCode,
        },
      });
    });

    return NextResponse.json({ ticket: updated, tickets: nextTickets });
  } catch (error) {
    console.error("Failed to update support ticket:", error);
    return NextResponse.json(
      { error: "Unable to update support ticket." },
      { status: 500 }
    );
  }
}
