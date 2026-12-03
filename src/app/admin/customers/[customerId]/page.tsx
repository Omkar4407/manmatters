"use client";

import {
  ArrowLeft,
  IndianRupee,
  Mail,
  Package,
  Phone,
  ShoppingBag,
  Ticket,
} from "lucide-react";
import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { supabase } from "@/lib/supabase/client";

type OrderItem = {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price: number;
  products: {
    id: string;
    name: string;
    image_url: string | null;
  } | null;
};

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  created_at: string;
};

type Order = {
  id: string;
  order_number: string;
  order_date: string;
  payment_status: string;
  order_status: string;
  tracking_number: string | null;
  courier: string | null;
  expected_delivery: string | null;
  delivery_address: string | null;
  total: number;
  items: OrderItem[];
};

type TicketData = {
  id: string;
  ticket_number: string;
  type: string;
  priority: string;
  status: string;
  subject: string;
  created_at: string;
};

type ApiData = {
  customer: Customer;
  orders: Order[];
  tickets: TicketData[];
  summary: {
    totalOrders: number;
    totalSpent: number;
    totalTickets: number;
    activeTickets: number;
  };
};

function formatPrice(value: number) {
  return `₹${value.toLocaleString(
    "en-IN"
  )}`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
}

function label(value: string) {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) =>
      c.toUpperCase()
    );
}

function statusClass(status: string) {
  if (
    status === "DELIVERED" ||
    status === "RESOLVED" ||
    status === "CLOSED"
  ) {
    return "bg-green-100 text-green-700";
  }

  if (
    status === "CANCELLED" ||
    status === "DELAYED" ||
    status === "URGENT"
  ) {
    return "bg-red-100 text-red-700";
  }

  return "bg-blue-100 text-blue-700";
}

export default function CustomerDetailPage({
  params,
}: {
  params: Promise<{
    customerId: string;
  }>;
}) {
  const [data, setData] =
    useState<ApiData | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    async function loadCustomer() {
      try {
        const { customerId } =
          await params;

        const {
          data: sessionData,
          error: sessionError,
        } =
          await supabase.auth.getSession();

        if (sessionError) {
          throw new Error(
            sessionError.message
          );
        }

        const token =
          sessionData.session
            ?.access_token;

        if (!token) {
          throw new Error(
            "Admin session expired. Please log in again."
          );
        }

        const response =
          await fetch(
            `/api/admin/customers/${customerId}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

        const result =
          await response.json();

        if (!response.ok) {
          throw new Error(
            result.error ||
              "Failed to load customer"
          );
        }

        setData(result);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Failed to load customer"
        );
      } finally {
        setLoading(false);
      }
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCustomer();
  }, [params]);

  if (loading) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Loading customer...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6">
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error ||
            "Customer not found"}
        </div>
      </div>
    );
  }

  const {
    customer,
    orders,
    tickets,
    summary,
  } = data;

  return (
    <div className="space-y-6 p-6">
      <button
        onClick={() =>
          (window.location.href =
            "/admin/customers")
        }
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Customers
      </button>

      <section className="rounded-xl border bg-card p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">
              {customer.name}
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              Customer since{" "}
              {formatDate(
                customer.created_at
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-5 text-sm">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-muted-foreground" />
              {customer.email}
            </div>

            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              {customer.phone}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-4">
        <Stat
          icon={<ShoppingBag />}
          label="Orders"
          value={summary.totalOrders}
        />

        <Stat
          icon={<IndianRupee />}
          label="Total Spent"
          value={formatPrice(
            summary.totalSpent
          )}
        />

        <Stat
          icon={<Ticket />}
          label="Support Tickets"
          value={summary.totalTickets}
        />

        <Stat
          icon={<Package />}
          label="Active Tickets"
          value={summary.activeTickets}
        />
      </div>

      <section className="rounded-xl border bg-card">
        <div className="border-b p-5">
          <h2 className="font-semibold">
            Order History
          </h2>
        </div>

        <div className="divide-y">
          {orders.length === 0 ? (
            <div className="p-6 text-sm text-muted-foreground">
              No orders found.
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="p-5"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="font-medium">
                      {order.order_number}
                    </div>

                    <div className="mt-1 text-xs text-muted-foreground">
                      {formatDate(
                        order.order_date
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${statusClass(
                        order.order_status
                      )}`}
                    >
                      {label(
                        order.order_status
                      )}
                    </span>

                    <span className="text-sm font-medium">
                      {formatPrice(
                        order.total
                      )}
                    </span>
                  </div>
                </div>

                {order.items.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {order.items.map(
                      (item) => (
                        <div
                          key={item.id}
                          className="flex justify-between rounded-lg bg-muted/40 p-3 text-sm"
                        >
                          <span>
                            {item.products
                              ?.name ||
                              "Product"}{" "}
                            ×{" "}
                            {item.quantity}
                          </span>

                          <span>
                            {formatPrice(
                              Number(
                                item.price
                              ) *
                                Number(
                                  item.quantity
                                )
                            )}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      <section className="rounded-xl border bg-card">
        <div className="border-b p-5">
          <h2 className="font-semibold">
            Support History
          </h2>
        </div>

        <div className="divide-y">
          {tickets.length === 0 ? (
            <div className="p-6 text-sm text-muted-foreground">
              No support tickets found.
            </div>
          ) : (
            tickets.map((ticket) => (
              <div
                key={ticket.id}
                className="p-5"
              >
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="font-medium">
                      {
                        ticket.ticket_number
                      }
                    </div>

                    <div className="mt-1">
                      {ticket.subject}
                    </div>

                    <div className="mt-1 text-xs text-muted-foreground">
                      {label(ticket.type)}{" "}
                      ·{" "}
                      {formatDate(
                        ticket.created_at
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${statusClass(
                        ticket.status
                      )}`}
                    >
                      {label(
                        ticket.status
                      )}
                    </span>

                    <span className="rounded-full bg-muted px-3 py-1 text-xs">
                      {label(
                        ticket.priority
                      )}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="mb-3 h-5 w-5 text-muted-foreground">
        {icon}
      </div>

      <p className="text-sm text-muted-foreground">
        {label}
      </p>

      <p className="mt-1 text-2xl font-semibold">
        {value}
      </p>
    </div>
  );
}