"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  ShoppingBag,
  Ticket,
  Users,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { supabase } from "@/lib/supabase/client";

type RecentOrder = {
  id: string;
  order_number: string;
  order_status: string;
  order_date: string;
  customers: {
    name: string;
  } | null;
};

type RecentTicket = {
  id: string;
  ticket_number: string;
  subject: string;
  status: string;
  priority: string;
  created_at: string;
  customers: {
    name: string;
  } | null;
};

type DashboardData = {
  stats: {
    customers: number;
    orders: number;
    tickets: number;
    activeTickets: number;
    urgentTickets: number;
    deliveredOrders: number;
  };
  orderStatus: Record<string, number>;
  recentOrders: RecentOrder[];
  recentTickets: RecentTicket[];
};

function label(value: string) {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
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

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        const {
          data: sessionData,
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) {
          throw new Error(sessionError.message);
        }

        const token =
          sessionData.session?.access_token;

        if (!token) {
          throw new Error(
            "Admin session expired. Please log in again."
          );
        }

        const response = await fetch(
          "/api/admin/dashboard",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error ||
              "Failed to load dashboard"
          );
        }

        setData(result);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Failed to load dashboard"
        );
      } finally {
        setLoading(false);
      }
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Loading dashboard...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6">
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error || "Dashboard unavailable"}
        </div>
      </div>
    );
  }

  const stats = data.stats;

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">
          Dashboard
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Overview of customer care operations.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        <Metric
          icon={<Users />}
          label="Customers"
          value={stats.customers}
        />

        <Metric
          icon={<ShoppingBag />}
          label="Orders"
          value={stats.orders}
        />

        <Metric
          icon={<Ticket />}
          label="Tickets"
          value={stats.tickets}
        />

        <Metric
          icon={<Clock3 />}
          label="Active"
          value={stats.activeTickets}
        />

        <Metric
          icon={<AlertTriangle />}
          label="Urgent"
          value={stats.urgentTickets}
        />

        <Metric
          icon={<CheckCircle2 />}
          label="Delivered"
          value={stats.deliveredOrders}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card">
          <div className="flex items-center justify-between border-b p-5">
            <div>
              <h2 className="font-semibold">
                Recent Orders
              </h2>

              <p className="text-xs text-muted-foreground">
                Latest customer orders
              </p>
            </div>

            <button
              onClick={() =>
                (window.location.href =
                  "/admin/orders")
              }
              className="text-xs font-medium hover:underline"
            >
              View all
            </button>
          </div>

          <div className="divide-y">
            {data.recentOrders.length === 0 ? (
              <Empty text="No orders found." />
            ) : (
              data.recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between gap-4 p-4"
                >
                  <div>
                    <div className="font-medium">
                      {order.order_number}
                    </div>

                    <div className="mt-1 text-xs text-muted-foreground">
                      {order.customers?.name ||
                        "Customer"}{" "}
                      ·{" "}
                      {formatDate(
                        order.order_date
                      )}
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${statusClass(
                      order.order_status
                    )}`}
                  >
                    {label(order.order_status)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-xl border bg-card">
          <div className="flex items-center justify-between border-b p-5">
            <div>
              <h2 className="font-semibold">
                Recent Tickets
              </h2>

              <p className="text-xs text-muted-foreground">
                Latest customer issues
              </p>
            </div>

            <button
              onClick={() =>
                (window.location.href =
                  "/admin/tickets")
              }
              className="text-xs font-medium hover:underline"
            >
              View all
            </button>
          </div>

          <div className="divide-y">
            {data.recentTickets.length === 0 ? (
              <Empty text="No tickets found." />
            ) : (
              data.recentTickets.map(
                (ticket) => (
                  <div
                    key={ticket.id}
                    className="flex items-center justify-between gap-4 p-4"
                  >
                    <div className="min-w-0">
                      <div className="font-medium">
                        {
                          ticket.ticket_number
                        }
                      </div>

                      <div className="mt-1 truncate text-sm">
                        {ticket.subject}
                      </div>

                      <div className="mt-1 text-xs text-muted-foreground">
                        {ticket.customers
                          ?.name ||
                          "Customer"}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${statusClass(
                        ticket.status
                      )}`}
                    >
                      {label(
                        ticket.status
                      )}
                    </span>
                  </div>
                )
              )
            )}
          </div>
        </section>
      </div>

      <section className="rounded-xl border bg-card">
        <div className="border-b p-5">
          <h2 className="font-semibold">
            Order Status
          </h2>
        </div>

        <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(
            data.orderStatus
          ).map(([status, count]) => (
            <div
              key={status}
              className="flex items-center justify-between rounded-lg bg-muted/40 p-4"
            >
              <span className="text-sm">
                {label(status)}
              </span>

              <span className="font-semibold">
                {count}
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <QuickAction
          title="Manage Orders"
          description="Search and review customer orders."
          href="/admin/orders"
        />

        <QuickAction
          title="Support Tickets"
          description="Review and resolve customer issues."
          href="/admin/tickets"
        />

        <QuickAction
          title="Analytics"
          description="View operational performance."
          href="/admin/analytics"
        />
      </div>
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="mb-3 h-5 w-5 text-muted-foreground">
        {icon}
      </div>

      <p className="text-xs text-muted-foreground">
        {label}
      </p>

      <p className="mt-1 text-2xl font-semibold">
        {value}
      </p>
    </div>
  );
}

function QuickAction({
  title,
  description,
  href,
}: {
  title: string;
  description: string;
  href: string;
}) {
  return (
    <button
      onClick={() =>
        (window.location.href = href)
      }
      className="group rounded-xl border bg-card p-5 text-left transition hover:bg-muted/30"
    >
      <div className="flex items-center justify-between">
        <div className="font-medium">
          {title}
        </div>

        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </div>

      <p className="mt-2 text-sm text-muted-foreground">
        {description}
      </p>
    </button>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="p-5 text-sm text-muted-foreground">
      {text}
    </div>
  );
}