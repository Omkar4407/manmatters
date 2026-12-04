"use client";

import { FormEvent, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  FileImage,
  Package,
  Search,
  ShieldAlert,
} from "lucide-react";
import Link from "next/link";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Ticket = {
  id: string;
  ticketNumber: string;
  type: string;
  priority: string;
  status: string;
  subject: string;
  description: string;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
};

type Customer = {
  name: string;
  email: string;
};

type Order = {
  id: string;
  order_number: string;
  order_status: string;
  tracking_number: string | null;
  courier: string | null;
  expected_delivery: string | null;
} | null;

type Product = {
  id: string;
  name: string;
  image_url: string | null;
} | null;

type Attachment = {
  id: string;
  file_name: string;
  file_type: string;
  file_url: string;
  created_at: string;
};

type TicketResponse = {
  success: boolean;
  error?: string;
  ticket?: Ticket;
  customer?: Customer;
  order?: Order;
  product?: Product;
  attachments?: Attachment[];
};

const statusLabels: Record<string, string> = {
  OPEN: "Open",
  UNDER_REVIEW: "Under Review",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

const typeLabels: Record<string, string> = {
  DAMAGED_PRODUCT: "Damaged Product",
  WRONG_PRODUCT: "Wrong Product",
  MISSING_PRODUCT: "Missing Product",
  ORDER_NOT_RECEIVED: "Order Not Received",
  DELIVERY_ISSUE: "Delivery Issue",
  REFUND: "Refund",
  RETURN: "Return",
  OTHER: "Other",
};

const priorityLabels: Record<string, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

function formatDate(date: string | null) {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getStatusClass(status: string) {
  switch (status) {
    case "OPEN":
      return "bg-sky-50 text-sky-800 border-sky-200";
    case "UNDER_REVIEW":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "IN_PROGRESS":
      return "bg-primary/10 text-primary border-primary/20";
    case "RESOLVED":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "CLOSED":
      return "bg-muted text-muted-foreground border-border";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

function getPriorityClass(priority: string) {
  switch (priority) {
    case "URGENT":
      return "bg-red-50 text-red-800 border-red-200";
    case "HIGH":
      return "bg-orange-50 text-orange-800 border-orange-200";
    case "MEDIUM":
      return "bg-amber-50 text-amber-800 border-amber-200";
    default:
      return "bg-sky-50 text-sky-800 border-sky-200";
  }
}

export default function SupportTicketPage() {
  const [ticketNumber, setTicketNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [ticketData, setTicketData] = useState<TicketResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setTicketData(null);

    if (!ticketNumber.trim() || !phone.trim()) {
      setError("Please enter your ticket number and phone number.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/support/tickets/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketNumber: ticketNumber.trim(),
          phone: phone.trim(),
        }),
      });

      const data: TicketResponse = await response.json();

      if (!response.ok || !data.success) {
        setError(data.error || "Unable to find your ticket.");
        return;
      }

      setTicketData(data);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function resetSearch() {
    setTicketData(null);
    setError("");
    setTicketNumber("");
    setPhone("");
  }

  if (ticketData?.ticket) {
    const ticket = ticketData.ticket;

    return (
      <main className="flex min-h-screen flex-col bg-atmosphere">
        <SiteHeader />

        <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
          <Link
            href="/track"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to order tracking
          </Link>

          <div className="mb-8 animate-fade-up">
            <p className="text-sm font-medium text-primary">Support ticket</p>

            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="font-heading text-3xl font-semibold tracking-tight">
                  {ticket.ticketNumber}
                </h1>
                <p className="mt-1 text-muted-foreground">{ticket.subject}</p>
              </div>

              <Button variant="outline" onClick={resetSearch}>
                Track another ticket
              </Button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="flex flex-col gap-6 lg:col-span-2">
              <section className="rounded-2xl border border-border/70 bg-card p-6">
                <div className="flex items-start gap-4">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    {ticket.status === "RESOLVED" ||
                    ticket.status === "CLOSED" ? (
                      <CheckCircle2 className="size-5 text-emerald-600" />
                    ) : (
                      <Clock3 className="size-5" />
                    )}
                  </div>

                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">
                      Current status
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <span
                        className={cn(
                          "rounded-full border px-3 py-1 text-sm font-semibold",
                          getStatusClass(ticket.status)
                        )}
                      >
                        {statusLabels[ticket.status] || ticket.status}
                      </span>

                      <span
                        className={cn(
                          "rounded-full border px-3 py-1 text-sm font-semibold",
                          getPriorityClass(ticket.priority)
                        )}
                      >
                        {priorityLabels[ticket.priority] || ticket.priority}{" "}
                        priority
                      </span>
                    </div>

                    <p className="mt-3 text-sm text-muted-foreground">
                      Last updated {formatDate(ticket.updatedAt)}
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-border/70 bg-card p-6">
                <p className="text-sm font-medium text-muted-foreground">
                  Reported issue
                </p>
                <h2 className="mt-1 font-heading text-xl font-semibold tracking-tight">
                  {typeLabels[ticket.type] || ticket.type}
                </h2>

                <div className="mt-5 rounded-xl bg-muted/50 p-4">
                  <p className="whitespace-pre-wrap text-sm leading-6 text-foreground/90">
                    {ticket.description}
                  </p>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Submitted
                    </p>
                    <p className="mt-1 text-sm">{formatDate(ticket.createdAt)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Ticket number
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {ticket.ticketNumber}
                    </p>
                  </div>
                </div>
              </section>

              {ticket.adminNotes && (
                <section className="rounded-2xl border border-primary/20 bg-primary/5 p-6">
                  <div className="flex gap-3">
                    <ShieldAlert className="mt-0.5 size-5 shrink-0 text-primary" />
                    <div>
                      <h2 className="font-semibold text-foreground">
                        Support team update
                      </h2>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-foreground/80">
                        {ticket.adminNotes}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {ticketData.attachments &&
                ticketData.attachments.length > 0 && (
                  <section className="rounded-2xl border border-border/70 bg-card p-6">
                    <p className="text-sm font-medium text-muted-foreground">
                      Evidence submitted
                    </p>
                    <h2 className="mt-1 font-heading text-xl font-semibold tracking-tight">
                      Uploaded files
                    </h2>

                    <div className="mt-4 flex flex-col gap-3">
                      {ticketData.attachments.map((attachment) => (
                        <div
                          key={attachment.id}
                          className="flex items-center gap-3 rounded-xl border border-border/70 p-4"
                        >
                          <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
                            <FileImage className="size-5 text-muted-foreground" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">
                              {attachment.file_name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Uploaded {formatDate(attachment.created_at)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
            </div>

            <div className="flex flex-col gap-6">
              <section className="rounded-2xl border border-border/70 bg-card p-6">
                <p className="text-sm font-medium text-muted-foreground">
                  Customer
                </p>
                <h2 className="mt-1 font-heading text-lg font-semibold">
                  {ticketData.customer?.name}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {ticketData.customer?.email}
                </p>
              </section>

              {ticketData.product && (
                <section className="rounded-2xl border border-border/70 bg-card p-6">
                  <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                      <Package className="size-5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Product
                      </p>
                      <p className="mt-1 font-semibold">
                        {ticketData.product.name}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {ticketData.order && (
                <section className="rounded-2xl border border-border/70 bg-card p-6">
                  <p className="text-sm font-medium text-muted-foreground">
                    Related order
                  </p>
                  <h2 className="mt-1 font-heading text-lg font-semibold">
                    {ticketData.order.order_number}
                  </h2>

                  <div className="mt-4 flex flex-col gap-3 text-sm">
                    <div className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Status</span>
                      <span className="font-medium">
                        {ticketData.order.order_status}
                      </span>
                    </div>

                    {ticketData.order.courier && (
                      <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">Courier</span>
                        <span className="font-medium">
                          {ticketData.order.courier}
                        </span>
                      </div>
                    )}

                    {ticketData.order.tracking_number && (
                      <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">Tracking</span>
                        <span className="font-medium">
                          {ticketData.order.tracking_number}
                        </span>
                      </div>
                    )}

                    {ticketData.order.expected_delivery && (
                      <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">
                          Expected delivery
                        </span>
                        <span className="font-medium">
                          {formatDate(ticketData.order.expected_delivery)}
                        </span>
                      </div>
                    )}
                  </div>
                </section>
              )}

              <section className="rounded-2xl bg-atmosphere-deep p-6 text-white">
                <h2 className="font-heading font-semibold">Need more help?</h2>
                <p className="mt-2 text-sm leading-6 text-white/70">
                  Keep your ticket number handy when contacting customer
                  support.
                </p>
                <Button
                  asChild
                  className="mt-4 bg-white text-[oklch(0.22_0.03_230)] hover:bg-white/90"
                >
                  <Link href="/support">Ask AI support</Link>
                </Button>
              </section>
            </div>
          </div>
        </div>

        <SiteFooter />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col bg-atmosphere">
      <SiteHeader />

      <div className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-12 sm:px-6">
        <div className="w-full animate-fade-up">
          <Link
            href="/track"
            className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to order tracking
          </Link>

          <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-[0_20px_50px_-40px_oklch(0.35_0.05_220_/_0.4)] sm:p-8">
            <p className="text-sm font-medium text-primary">Support</p>
            <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight">
              Track your ticket
            </h1>
            <p className="mt-2 text-muted-foreground leading-7">
              Enter your ticket number and phone number to view the latest
              update.
            </p>

            <form onSubmit={handleLookup} className="mt-8 flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="ticketNumber"
                  className="text-sm font-medium"
                >
                  Ticket number
                </label>
                <Input
                  id="ticketNumber"
                  value={ticketNumber}
                  onChange={(event) => setTicketNumber(event.target.value)}
                  placeholder="MM-TKT-0002"
                  className="h-12"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="phone" className="text-sm font-medium">
                  Phone number
                </label>
                <Input
                  id="phone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="9876500000"
                  inputMode="numeric"
                  className="h-12"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="h-12 w-full"
              >
                <Search className="size-4" />
                {loading ? "Finding ticket..." : "Track ticket"}
              </Button>
            </form>

            <div className="mt-6 rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">Example</p>
              <p className="mt-1">Ticket: MM-TKT-0002</p>
              <p>Use the phone number associated with the ticket.</p>
            </div>
          </div>
        </div>
      </div>

      <SiteFooter />
    </main>
  );
}
