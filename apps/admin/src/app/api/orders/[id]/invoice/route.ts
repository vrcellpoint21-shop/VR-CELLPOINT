import { NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";
import { verifyCustomerToken } from "@/shared/security/auth-security";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const url = new URL(request.url);
  const authHeader = request.headers.get("authorization");
  const headerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;
  const queryToken = url.searchParams.get("token");
  const token = headerToken ?? queryToken;

  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const verified = await verifyCustomerToken(token, "access");
  if (!verified) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const { id } = await context.params;
  const order = await prisma.order.findFirst({
    where: {
      OR: [{ id }, { orderNumber: id }],
      customerId: verified.sub,
    },
    include: {
      items: true,
      customer: {
        include: {
          b2bApplication: true,
        },
      },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const invoiceNumber = `INV-${order.orderNumber.replace(/^ORD-?/i, "")}`;
  const subtotal = Number(order.subtotal);
  const discountAmount = Number(order.discountAmount);
  const taxable = Math.max(0, subtotal - discountAmount);
  const taxAmount = Number(order.taxAmount);
  const cgst = Math.round((taxAmount / 2) * 100) / 100;
  const sgst = Math.round((taxAmount - cgst) * 100) / 100;
  const shippingCharge = Number(order.shippingCharge);
  const totalAmount = Number(order.totalAmount);
  const buyerName =
    order.customer.b2bApplication?.businessName ?? order.customer.fullName;
  const buyerGstin = order.customer.b2bApplication?.gstNumber ?? "Unregistered";
  const addr = (order.shippingAddress ?? {}) as Record<string, string>;

  if (url.searchParams.get("format") === "json") {
    return NextResponse.json({
      invoiceNumber,
      orderNumber: order.orderNumber,
      date: order.createdAt.toISOString().slice(0, 10),
      buyerName,
      buyerGstin,
      taxable,
      cgst,
      sgst,
      shippingCharge,
      totalAmount,
      paymentStatus: order.paymentStatus,
      items: order.items.map((item) => ({
        productId: item.productId,
        name: item.productNameSnapshot,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        totalPrice: Number(item.totalPrice),
      })),
    });
  }

  const rowsHtml = order.items
    .map(
      (item, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${escapeHtml(item.productNameSnapshot)}<br/><small>Product ID: ${escapeHtml(item.productId)}</small></td>
        <td class="num">${item.quantity}</td>
        <td class="num">₹${Number(item.unitPrice).toLocaleString("en-IN")}</td>
        <td class="num">₹${Number(item.totalPrice).toLocaleString("en-IN")}</td>
      </tr>`
    )
    .join("");

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>GST Invoice ${escapeHtml(invoiceNumber)}</title>
  <style>
    body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #0f172a; margin: 24px; background: #f8fafc; }
    .sheet { max-width: 760px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 28px; }
    .top { display: flex; justify-content: space-between; gap: 16px; border-bottom: 2px solid #1d4ed8; padding-bottom: 16px; }
    h1 { margin: 0; color: #1d4ed8; font-size: 22px; }
    .muted { color: #64748b; font-size: 13px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 18px 0; }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 10px 8px; text-align: left; }
    th { background: #f1f5f9; font-weight: 700; }
    .num { text-align: right; white-space: nowrap; }
    .totals { width: 280px; margin-left: auto; margin-top: 16px; font-size: 13px; }
    .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
    .totals .grand { border-top: 2px solid #0f172a; margin-top: 6px; padding-top: 8px; font-weight: 800; font-size: 15px; }
    .actions { margin-top: 20px; display: flex; justify-content: flex-end; }
    button { background: #1d4ed8; color: #fff; border: none; border-radius: 8px; padding: 10px 16px; font-weight: 600; cursor: pointer; }
    @media print { body { background: #fff; margin: 0; } .sheet { border: none; } .actions { display: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="top">
      <div>
        <h1>VR Mall</h1>
        <div class="muted">Tax Invoice (GST)</div>
      </div>
      <div style="text-align:right">
        <div><strong>Invoice:</strong> ${escapeHtml(invoiceNumber)}</div>
        <div class="muted">Order: ${escapeHtml(order.orderNumber)}</div>
        <div class="muted">Date: ${escapeHtml(order.createdAt.toISOString().slice(0, 10))}</div>
      </div>
    </div>
    <div class="grid">
      <div class="box">
        <strong>Billed To</strong><br/>
        ${escapeHtml(buyerName)}<br/>
        GSTIN: ${escapeHtml(buyerGstin)}<br/>
        ${escapeHtml(addr.line1 ?? "")} ${escapeHtml(addr.city ?? "")} ${escapeHtml(addr.state ?? "")} ${escapeHtml(addr.postalCode ?? "")}
      </div>
      <div class="box">
        <strong>Payment & Status</strong><br/>
        Order Status: ${escapeHtml(order.status)}<br/>
        Payment Status: ${escapeHtml(order.paymentStatus)}
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Item</th>
          <th class="num">Qty</th>
          <th class="num">Rate</th>
          <th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="totals">
      <div><span>Taxable Value</span><span>₹${taxable.toLocaleString("en-IN")}</span></div>
      <div><span>CGST (9%)</span><span>₹${cgst.toLocaleString("en-IN")}</span></div>
      <div><span>SGST (9%)</span><span>₹${sgst.toLocaleString("en-IN")}</span></div>
      <div><span>Shipping</span><span>₹${shippingCharge.toLocaleString("en-IN")}</span></div>
      <div class="grand"><span>Total</span><span>₹${totalAmount.toLocaleString("en-IN")}</span></div>
    </div>
    <div class="actions">
      <button onclick="window.print()">Print / Save PDF</button>
    </div>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `inline; filename="${invoiceNumber}.html"`,
    },
  });
}
