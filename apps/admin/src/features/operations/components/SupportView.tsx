"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";

interface SupportMessage {
  id: string;
  sender: string;
  role: "CUSTOMER" | "ADMIN" | "INTERNAL";
  body: string;
  timestamp: string;
}

interface SupportTicket {
  id: string;
  ticketCode: string;
  title: string;
  customerName: string;
  customerType: "B2B" | "B2C";
  category: "RMA Claim" | "GST Invoice" | "High Priority" | "Resolved";
  status: "OPEN" | "RMA_APPROVED" | "RESOLVED";
  orderNumber: string;
  productId: string;
  createdAtLabel: string;
  messages: SupportMessage[];
}

function categoryBadgeClass(category: SupportTicket["category"]): string {
  switch (category) {
    case "RMA Claim":
      return "bg-amber-100 text-amber-800";
    case "GST Invoice":
      return "bg-blue-100 text-blue-800";
    case "High Priority":
      return "bg-rose-100 text-rose-800";
    case "Resolved":
      return "bg-emerald-100 text-emerald-800";
  }
}

export function SupportView() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCustomer, setNewCustomer] = useState("");
  const [newType, setNewType] = useState<"B2B" | "B2C">("B2B");
  const [newCategory, setNewCategory] = useState<
    "RMA Claim" | "GST Invoice" | "High Priority"
  >("RMA Claim");
  const [newOrder, setNewOrder] = useState("#VP-");
  const [newProductId, setNewProductId] = useState("VR-");
  const [newMessage, setNewMessage] = useState("");

  useEffect(() => {
    fetch("/api/admin/support")
      .then(async (res) => {
        const json = (await res.json()) as {
          tickets?: SupportTicket[];
          error?: string;
        };
        if (!res.ok) {
          setFeedback({
            type: "err",
            text: json.error ?? "Unable to load support tickets.",
          });
          return;
        }
        const list = json.tickets ?? [];
        setTickets(list);
        if (list[0]) setSelectedId(list[0].id);
      })
      .catch(() => {
        setFeedback({ type: "err", text: "Network error loading tickets." });
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tickets;
    return tickets.filter(
      (t) =>
        t.ticketCode.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q) ||
        t.orderNumber.toLowerCase().includes(q)
    );
  }, [tickets, searchQuery]);

  const activeTicket =
    filteredTickets.find((t) => t.id === selectedId) ??
    filteredTickets[0] ??
    null;

  const openCount = tickets.filter((t) => t.status === "OPEN").length;
  const rmaCount = tickets.filter((t) => t.category === "RMA Claim").length;
  const resolvedCount = tickets.filter((t) => t.status !== "OPEN").length;

  const handleTicketAction = async (
    action: "REPLY" | "INTERNAL_NOTE" | "APPROVE_RMA"
  ) => {
    if (!activeTicket) return;
    if ((action === "REPLY" || action === "INTERNAL_NOTE") && !replyText.trim()) {
      setFeedback({ type: "err", text: "Enter a message before sending." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeTicket.id,
          action,
          body: replyText.trim() || undefined,
        }),
      });
      const json = (await res.json()) as {
        tickets?: SupportTicket[];
        error?: string;
      };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error ?? "Failed to update ticket.",
        });
        return;
      }
      if (json.tickets) setTickets(json.tickets);
      if (action !== "APPROVE_RMA") setReplyText("");
      setFeedback({
        type: "ok",
        text:
          action === "APPROVE_RMA"
            ? `RMA Replacement approved for ${activeTicket.ticketCode}.`
            : action === "INTERNAL_NOTE"
              ? "Internal note added."
              : "Reply sent to customer.",
      });
    } catch {
      setFeedback({ type: "err", text: "Network error updating ticket." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateTicket = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle,
          customerName: newCustomer,
          customerType: newType,
          category: newCategory,
          orderNumber: newOrder,
          productId: newProductId,
          message: newMessage,
        }),
      });
      const json = (await res.json()) as {
        ticket?: SupportTicket;
        tickets?: SupportTicket[];
        error?: string;
      };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error ?? "Unable to create ticket.",
        });
        return;
      }
      if (json.tickets) setTickets(json.tickets);
      if (json.ticket) setSelectedId(json.ticket.id);
      setShowCreate(false);
      setNewTitle("");
      setNewCustomer("");
      setNewOrder("#VP-");
      setNewProductId("VR-");
      setNewMessage("");
      setFeedback({ type: "ok", text: "Support ticket created." });
    } catch {
      setFeedback({ type: "err", text: "Network error creating ticket." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight text-on-surface">
              Support &amp; RMA Tickets
            </h1>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Resolve warranty replacements, DOA part claims, and B2B billing
              inquiries.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ticket ID, shop name, or order..."
              className="w-full sm:w-64 rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
            />
            <button
              type="button"
              onClick={() => setShowCreate((prev) => !prev)}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary"
            >
              {showCreate ? "Close Form" : "+ Create Ticket"}
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`rounded-lg border px-4 py-3 text-xs font-medium ${
              feedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {showCreate && (
          <form
            onSubmit={handleCreateTicket}
            className="grid gap-4 rounded-xl border border-outline-variant bg-surface p-5 sm:grid-cols-3"
          >
            <input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Issue summary"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs sm:col-span-2"
            />
            <select
              value={newCategory}
              onChange={(e) =>
                setNewCategory(
                  e.target.value as "RMA Claim" | "GST Invoice" | "High Priority"
                )
              }
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
            >
              <option value="RMA Claim">RMA Claim</option>
              <option value="GST Invoice">GST Invoice</option>
              <option value="High Priority">High Priority</option>
            </select>
            <input
              required
              value={newCustomer}
              onChange={(e) => setNewCustomer(e.target.value)}
              placeholder="Customer / Shop Name"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
            />
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as "B2B" | "B2C")}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs"
            >
              <option value="B2B">B2B Partner</option>
              <option value="B2C">B2C Retail</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                value={newOrder}
                onChange={(e) => setNewOrder(e.target.value)}
                placeholder="Order #"
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-xs"
              />
              <input
                required
                value={newProductId}
                onChange={(e) => setNewProductId(e.target.value)}
                placeholder="Product ID"
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-xs"
              />
            </div>
            <textarea
              required
              rows={2}
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Describe the customer issue or RMA claim..."
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-xs sm:col-span-3"
            />
            <div className="flex justify-end sm:col-span-3">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary"
              >
                {submitting ? "Creating..." : "Submit Ticket"}
              </button>
            </div>
          </form>
        )}

        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <article className="rounded-xl border border-outline-variant bg-surface p-4">
            <p className="text-xs font-semibold text-on-surface-variant">
              Open Tickets
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-on-surface">
              {openCount}
            </p>
          </article>
          <article className="rounded-xl border border-outline-variant bg-surface p-4">
            <p className="text-xs font-semibold text-on-surface-variant">
              Warranty RMA
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-amber-700">
              {rmaCount}
            </p>
          </article>
          <article className="rounded-xl border border-outline-variant bg-surface p-4">
            <p className="text-xs font-semibold text-on-surface-variant">
              Avg. First Reply
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-primary">
              24 mins
            </p>
          </article>
          <article className="rounded-xl border border-outline-variant bg-surface p-4">
            <p className="text-xs font-semibold text-on-surface-variant">
              Resolved / Approved
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
              {resolvedCount}
            </p>
          </article>
        </section>

        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="divide-y divide-outline-variant overflow-hidden rounded-xl border border-outline-variant bg-surface lg:col-span-5">
            {loading ? (
              <div className="p-6 text-center text-xs text-on-surface-variant">
                Loading ticket queue...
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="p-6 text-center text-xs text-on-surface-variant">
                No tickets match your search.
              </div>
            ) : (
              filteredTickets.map((ticket) => {
                const selected = activeTicket?.id === ticket.id;
                return (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => setSelectedId(ticket.id)}
                    className={`flex w-full flex-col gap-1 p-4 text-left transition ${
                      selected
                        ? "bg-primary-container/60"
                        : "hover:bg-surface-container-low"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-primary">
                        {ticket.ticketCode}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${categoryBadgeClass(
                          ticket.category
                        )}`}
                      >
                        {ticket.category}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-on-surface">
                      {ticket.title}
                    </p>
                    <p className="text-[11px] text-on-surface-variant">
                      {ticket.customerName} ({ticket.customerType}) ⬢{" "}
                      {ticket.createdAtLabel}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          <div className="rounded-xl border border-outline-variant bg-surface p-5 lg:col-span-7">
            {!activeTicket ? (
              <div className="py-12 text-center text-xs text-on-surface-variant">
                Select a ticket from the queue to view details.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-primary">
                        {activeTicket.ticketCode}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${categoryBadgeClass(
                          activeTicket.category
                        )}`}
                      >
                        {activeTicket.category}
                      </span>
                    </div>
                    <h2 className="mt-1 text-base font-bold text-on-surface">
                      {activeTicket.title}
                    </h2>
                    <p className="text-xs text-on-surface-variant">
                      {activeTicket.customerName} ⬢ Order{" "}
                      {activeTicket.orderNumber} ⬢ Product ID: {activeTicket.productId}
                    </p>
                  </div>

                  {activeTicket.status === "OPEN" && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleTicketAction("APPROVE_RMA")}
                      className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      Approve RMA Replacement
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {activeTicket.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-lg border p-3.5 text-xs ${
                        msg.role === "INTERNAL"
                          ? "border-amber-200 bg-amber-50/70"
                          : msg.role === "ADMIN"
                            ? "border-primary/20 bg-primary-container/25"
                            : "border-outline-variant bg-surface-container-low"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-on-surface">
                          {msg.sender}
                        </span>
                        <span className="text-[11px] text-on-surface-variant">
                          {msg.timestamp}
                        </span>
                      </div>
                      <p className="mt-1.5 leading-relaxed text-on-surface">
                        {msg.body}
                      </p>
                    </div>
                  ))}
                </div>

                <div>
                  <label
                    htmlFor="ticket-reply"
                    className="mb-1.5 block text-xs font-semibold text-on-surface"
                  >
                    Reply to Customer
                  </label>
                  <textarea
                    id="ticket-reply"
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write response or RMA pickup instructions..."
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low p-3 text-xs text-on-surface outline-none focus:border-primary"
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleTicketAction("INTERNAL_NOTE")}
                    className="rounded-lg border border-outline-variant bg-surface px-4 py-2 text-xs font-semibold text-on-surface hover:border-primary"
                  >
                    Add Internal Note
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleTicketAction("REPLY")}
                    className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-secondary"
                  >
                    Send Reply
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
