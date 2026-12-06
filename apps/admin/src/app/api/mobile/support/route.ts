import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyCustomerToken } from "@/lib/auth-security";

const SUPPORT_KEY = "support_tickets";

export interface CustomerSupportTicket {
  id: string;
  ticketCode: string;
  title: string;
  category: string;
  status: "OPEN" | "RMA_APPROVED" | "RESOLVED";
  orderNumber: string;
  sku: string;
  createdAtLabel: string;
  latestMessage: string;
  pickupInfo?: string;
}

interface StoredTicket {
  id: string;
  ticketCode: string;
  title: string;
  customerName: string;
  customerType: string;
  category: string;
  status: "OPEN" | "RMA_APPROVED" | "RESOLVED";
  orderNumber: string;
  sku: string;
  createdAtLabel: string;
  messages: Array<{ id: string; sender: string; role: string; body: string; timestamp: string }>;
  customerId?: string;
}

const createTicketSchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters."),
  category: z.enum(["RMA Claim", "GST Invoice", "General"]),
  orderNumber: z.string().trim().min(2, "Order number is required."),
  sku: z.string().trim().min(2, "SKU is required."),
  message: z.string().trim().min(10, "Please describe your issue in at least 10 characters."),
});

function getBearerToken(request: Request): string | null {
  const h = request.headers.get("authorization");
  return h?.startsWith("Bearer ") ? h.slice(7) : null;
}

async function loadAllTickets(): Promise<StoredTicket[]> {
  const record = await prisma.appSetting.findUnique({ where: { key: SUPPORT_KEY } });
  if (record?.value && Array.isArray(record.value)) {
    return record.value as unknown as StoredTicket[];
  }
  return [];
}

export async function GET(request: Request) {
  try {
    const bearerToken = getBearerToken(request);
    if (!bearerToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const verified = await verifyCustomerToken(bearerToken, "access");
    if (!verified) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const customer = await prisma.customer.findUnique({
      where: { id: verified.sub },
      select: { fullName: true, customerType: true },
    });
    if (!customer) {
      return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    }

    const all = await loadAllTickets();

    // Filter to this customer's tickets by customerId or by customerName match
    const mine: CustomerSupportTicket[] = all
      .filter(
        (t) =>
          t.customerId === verified.sub ||
          t.customerName === customer.fullName
      )
      .map((t) => {
        const lastMsg = t.messages[t.messages.length - 1];
        // Look for pickup info in admin messages
        const pickupMsg = t.messages
          .filter((m) => m.role === "ADMIN" && m.body.toLowerCase().includes("pickup"))
          .pop();

        return {
          id: t.id,
          ticketCode: t.ticketCode,
          title: t.title,
          category: t.category,
          status: t.status,
          orderNumber: t.orderNumber,
          sku: t.sku,
          createdAtLabel: t.createdAtLabel,
          latestMessage: lastMsg?.body ?? "",
          pickupInfo: pickupMsg?.body,
        };
      });

    return NextResponse.json({ tickets: mine });
  } catch (error) {
    console.error("Mobile support GET error:", error);
    return NextResponse.json({ error: "Unable to load support tickets." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const bearerToken = getBearerToken(request);
    if (!bearerToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const verified = await verifyCustomerToken(bearerToken, "access");
    if (!verified) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const customer = await prisma.customer.findUnique({
      where: { id: verified.sub },
      select: { fullName: true, customerType: true },
    });
    if (!customer) {
      return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    }

    const raw = await request.json().catch(() => null);
    if (!raw) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const parsed = createTicketSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid ticket data." },
        { status: 400 }
      );
    }

    const existing = await loadAllTickets();
    const num = 4800 + existing.length + 1;
    const customerTypeLabel =
      customer.customerType === "APPROVED_B2B" ? "B2B" : "B2C";

    const newTicket: StoredTicket = {
      id: `tkt-${num}`,
      ticketCode: `#TKT-${num}`,
      title: parsed.data.title,
      customerName: customer.fullName,
      customerId: verified.sub,
      customerType: customerTypeLabel,
      category: parsed.data.category,
      status: "OPEN",
      orderNumber: parsed.data.orderNumber,
      sku: parsed.data.sku,
      createdAtLabel: "Just now",
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: `${customer.fullName} (${customerTypeLabel})`,
          role: "CUSTOMER",
          body: parsed.data.message,
          timestamp: new Date().toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ],
    };

    const nextTickets = [newTicket, ...existing];
    const jsonValue = nextTickets as unknown as Prisma.InputJsonValue;

    await prisma.appSetting.upsert({
      where: { key: SUPPORT_KEY },
      update: { value: jsonValue },
      create: { key: SUPPORT_KEY, value: jsonValue },
    });

    const responseTicket: CustomerSupportTicket = {
      id: newTicket.id,
      ticketCode: newTicket.ticketCode,
      title: newTicket.title,
      category: newTicket.category,
      status: newTicket.status,
      orderNumber: newTicket.orderNumber,
      sku: newTicket.sku,
      createdAtLabel: newTicket.createdAtLabel,
      latestMessage: parsed.data.message,
    };

    return NextResponse.json({ ticket: responseTicket }, { status: 201 });
  } catch (error) {
    console.error("Mobile support POST error:", error);
    return NextResponse.json({ error: "Unable to create support ticket." }, { status: 500 });
  }
}
