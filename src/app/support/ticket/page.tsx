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
      return "bg-blue-50 text-blue-700 border-blue-200";

    case "UNDER_REVIEW":
      return "bg-amber-50 text-amber-700 border-amber-200";

    case "IN_PROGRESS":
      return "bg-purple-50 text-purple-700 border-purple-200";

    case "RESOLVED":
      return "bg-green-50 text-green-700 border-green-200";

    case "CLOSED":
      return "bg-gray-100 text-gray-700 border-gray-200";

    default:
      return "bg-gray-100 text-gray-700 border-gray-200";
  }
}

function getPriorityClass(priority: string) {
  switch (priority) {
    case "URGENT":
      return "bg-red-50 text-red-700 border-red-200";

    case "HIGH":
      return "bg-orange-50 text-orange-700 border-orange-200";

    case "MEDIUM":
      return "bg-yellow-50 text-yellow-700 border-yellow-200";

    default:
      return "bg-blue-50 text-blue-700 border-blue-200";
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
        headers: {
          "Content-Type": "application/json",
        },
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
      <main className="min-h-screen bg-gray-50">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          <Link
            href="/track"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Order Tracking
          </Link>

          <div className="mb-8">
            <p className="text-sm font-medium text-gray-500">
              Support Ticket
            </p>

            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-900">
                  {ticket.ticketNumber}
                </h1>

                <p className="mt-1 text-gray-600">
                  {ticket.subject}
                </p>
              </div>

              <button
                onClick={resetSearch}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
              >
                Track another ticket
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              {/* Status */}
              <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-50">
                    {ticket.status === "RESOLVED" ||
                    ticket.status === "CLOSED" ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                    ) : (
                      <Clock3 className="h-5 w-5 text-blue-600" />
                    )}
                  </div>

                  <div className="flex-1">
                    <p className="text-sm text-gray-500">
                      Current status
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <span
                        className={`rounded-full border px-3 py-1 text-sm font-semibold ${getStatusClass(
                          ticket.status
                        )}`}
                      >
                        {statusLabels[ticket.status] || ticket.status}
                      </span>

                      <span
                        className={`rounded-full border px-3 py-1 text-sm font-semibold ${getPriorityClass(
                          ticket.priority
                        )}`}
                      >
                        {priorityLabels[ticket.priority] ||
                          ticket.priority}{" "}
                        priority
                      </span>
                    </div>

                    <p className="mt-3 text-sm text-gray-600">
                      Last updated {formatDate(ticket.updatedAt)}
                    </p>
                  </div>
                </div>
              </section>

              {/* Issue */}
              <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="mb-5">
                  <p className="text-sm font-medium text-gray-500">
                    Reported issue
                  </p>

                  <h2 className="mt-1 text-xl font-semibold text-gray-900">
                    {typeLabels[ticket.type] || ticket.type}
                  </h2>
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700">
                    {ticket.description}
                  </p>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                      Submitted
                    </p>

                    <p className="mt-1 text-sm text-gray-700">
                      {formatDate(ticket.createdAt)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                      Ticket number
                    </p>

                    <p className="mt-1 text-sm font-semibold text-gray-900">
                      {ticket.ticketNumber}
                    </p>
                  </div>
                </div>
              </section>

              {/* Admin response */}
              {ticket.adminNotes && (
                <section className="rounded-2xl border border-blue-200 bg-blue-50 p-6">
                  <div className="flex gap-3">
                    <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />

                    <div>
                      <h2 className="font-semibold text-blue-900">
                        Support team update
                      </h2>

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-blue-800">
                        {ticket.adminNotes}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* Attachments */}
              {ticketData.attachments &&
                ticketData.attachments.length > 0 && (
                  <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-4">
                      <p className="text-sm font-medium text-gray-500">
                        Evidence submitted
                      </p>

                      <h2 className="mt-1 text-xl font-semibold text-gray-900">
                        Uploaded files
                      </h2>
                    </div>

                    <div className="space-y-3">
                      {ticketData.attachments.map((attachment) => (
                        <div
                          key={attachment.id}
                          className="flex items-center gap-3 rounded-xl border border-gray-200 p-4"
                        >
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100">
                            <FileImage className="h-5 w-5 text-gray-600" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-gray-900">
                              {attachment.file_name}
                            </p>

                            <p className="text-xs text-gray-500">
                              Uploaded {formatDate(attachment.created_at)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Customer */}
              <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-gray-500">
                  Customer
                </p>

                <h2 className="mt-1 text-lg font-semibold text-gray-900">
                  {ticketData.customer?.name}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {ticketData.customer?.email}
                </p>
              </section>

              {/* Product */}
              {ticketData.product && (
                <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100">
                      <Package className="h-5 w-5 text-gray-600" />
                    </div>

                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                        Product
                      </p>

                      <p className="mt-1 font-semibold text-gray-900">
                        {ticketData.product.name}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* Order */}
              {ticketData.order && (
                <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                  <p className="text-sm font-medium text-gray-500">
                    Related order
                  </p>

                  <h2 className="mt-1 text-lg font-semibold text-gray-900">
                    {ticketData.order.order_number}
                  </h2>

                  <div className="mt-4 space-y-3 text-sm">
                    <div className="flex justify-between gap-4">
                      <span className="text-gray-500">Status</span>
                      <span className="font-medium text-gray-900">
                        {ticketData.order.order_status}
                      </span>
                    </div>

                    {ticketData.order.courier && (
                      <div className="flex justify-between gap-4">
                        <span className="text-gray-500">Courier</span>
                        <span className="font-medium text-gray-900">
                          {ticketData.order.courier}
                        </span>
                      </div>
                    )}

                    {ticketData.order.tracking_number && (
                      <div className="flex justify-between gap-4">
                        <span className="text-gray-500">Tracking</span>
                        <span className="font-medium text-gray-900">
                          {ticketData.order.tracking_number}
                        </span>
                      </div>
                    )}

                    {ticketData.order.expected_delivery && (
                      <div className="flex justify-between gap-4">
                        <span className="text-gray-500">
                          Expected delivery
                        </span>
                        <span className="font-medium text-gray-900">
                          {formatDate(
                            ticketData.order.expected_delivery
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Help */}
              <section className="rounded-2xl bg-gray-900 p-6 text-white">
                <h2 className="font-semibold">
                  Need more help?
                </h2>

                <p className="mt-2 text-sm leading-6 text-gray-300">
                  Keep your ticket number handy when contacting
                  customer support.
                </p>
              </section>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto flex min-h-screen max-w-3xl items-center px-4 py-12 sm:px-6">
        <div className="w-full">
          <Link
            href="/track"
            className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Order Tracking
          </Link>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-8">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gray-900">
                <Search className="h-6 w-6 text-white" />
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-gray-900">
                Track your support ticket
              </h1>

              <p className="mt-2 text-gray-600">
                Enter your ticket number and phone number to view
                the latest support update.
              </p>
            </div>

            <form onSubmit={handleLookup} className="space-y-5">
              <div>
                <label
                  htmlFor="ticketNumber"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Ticket number
                </label>

                <input
                  id="ticketNumber"
                  value={ticketNumber}
                  onChange={(event) =>
                    setTicketNumber(event.target.value)
                  }
                  placeholder="MM-TKT-0002"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
                />
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Phone number
                </label>

                <input
                  id="phone"
                  value={phone}
                  onChange={(event) =>
                    setPhone(event.target.value)
                  }
                  placeholder="9876500000"
                  inputMode="numeric"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Search className="h-4 w-4" />

                {loading ? "Finding ticket..." : "Track ticket"}
              </button>
            </form>

            <div className="mt-6 rounded-lg bg-gray-50 p-4 text-sm text-gray-600">
              <p className="font-medium text-gray-900">
                Example
              </p>

              <p className="mt-1">
                Ticket: MM-TKT-0002
              </p>

              <p>
                Use the phone number associated with the ticket.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}