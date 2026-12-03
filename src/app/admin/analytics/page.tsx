"use client";

import {
  IndianRupee,
  ShoppingBag,
  Ticket,
  Users,
} from "lucide-react";
import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { supabase } from "@/lib/supabase/client";

type Analytics = {
  summary: {
    customers: number;
    orders: number;
    tickets: number;
    revenue: number;
    deliveredOrders: number;
    activeTickets: number;
  };

  statusDistribution:
    Record<string, number>;

  ticketStatusDistribution:
    Record<string, number>;

  ticketPriorityDistribution:
    Record<string, number>;

  ticketTypeDistribution:
    Record<string, number>;

  monthlyOrders: {
    month: string;
    count: number;
  }[];

  monthlyRevenue: {
    month: string;
    revenue: number;
  }[];
};

function label(value: string) {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) =>
      c.toUpperCase()
    );
}

function formatPrice(value: number) {
  return `₹${value.toLocaleString(
    "en-IN"
  )}`;
}

export default function AnalyticsPage() {
  const [data, setData] =
    useState<Analytics | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    async function loadAnalytics() {
      try {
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
            "/api/admin/analytics",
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
              "Failed to load analytics"
          );
        }

        setData(result);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Failed to load analytics"
        );
      } finally {
        setLoading(false);
      }
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Loading analytics...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6">
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error ||
            "Analytics unavailable"}
        </div>
      </div>
    );
  }

  const maxOrders = Math.max(
    ...data.monthlyOrders.map(
      (item) => item.count
    ),
    1
  );

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">
          Analytics
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Overview of customer, order and support performance.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Metric
          icon={<Users />}
          label="Customers"
          value={data.summary.customers}
        />

        <Metric
          icon={<ShoppingBag />}
          label="Orders"
          value={data.summary.orders}
        />

        <Metric
          icon={<IndianRupee />}
          label="Revenue"
          value={formatPrice(
            data.summary.revenue
          )}
        />

        <Metric
          icon={<Ticket />}
          label="Active Tickets"
          value={
            data.summary.activeTickets
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Monthly Orders">
          <div className="space-y-4">
            {data.monthlyOrders.length ===
            0 ? (
              <Empty />
            ) : (
              data.monthlyOrders.map(
                (item) => (
                  <div
                    key={item.month}
                  >
                    <div className="mb-1 flex justify-between text-xs">
                      <span>
                        {item.month}
                      </span>

                      <span className="font-medium">
                        {item.count}
                      </span>
                    </div>

                    <div className="h-3 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{
                          width: `${Math.max(
                            (item.count /
                              maxOrders) *
                              100,
                            4
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                )
              )
            )}
          </div>
        </Panel>

        <Panel title="Monthly Revenue">
          <div className="space-y-4">
            {data.monthlyRevenue.length ===
            0 ? (
              <Empty />
            ) : (
              data.monthlyRevenue.map(
                (item) => (
                  <div
                    key={item.month}
                    className="flex items-center justify-between rounded-lg bg-muted/40 p-3"
                  >
                    <span className="text-sm">
                      {item.month}
                    </span>

                    <span className="font-medium">
                      {formatPrice(
                        item.revenue
                      )}
                    </span>
                  </div>
                )
              )
            )}
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Distribution
          title="Order Status"
          data={
            data.statusDistribution
          }
        />

        <Distribution
          title="Ticket Status"
          data={
            data.ticketStatusDistribution
          }
        />

        <Distribution
          title="Ticket Priority"
          data={
            data.ticketPriorityDistribution
          }
        />
      </div>

      <Panel title="Support Issue Types">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {Object.entries(
            data.ticketTypeDistribution
          ).map(
            ([type, count]) => (
              <div
                key={type}
                className="rounded-lg border p-4"
              >
                <div className="text-xs text-muted-foreground">
                  {label(type)}
                </div>

                <div className="mt-1 text-2xl font-semibold">
                  {count}
                </div>
              </div>
            )
          )}
        </div>
      </Panel>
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

function Panel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border bg-card">
      <div className="border-b p-5">
        <h2 className="font-semibold">
          {title}
        </h2>
      </div>

      <div className="p-5">
        {children}
      </div>
    </section>
  );
}

function Distribution({
  title,
  data,
}: {
  title: string;
  data: Record<string, number>;
}) {
  const total =
    Object.values(data).reduce(
      (sum, value) =>
        sum + value,
      0
    );

  return (
    <Panel title={title}>
      <div className="space-y-3">
        {Object.entries(data).map(
          ([key, value]) => (
            <div key={key}>
              <div className="mb-1 flex justify-between text-xs">
                <span>
                  {label(key)}
                </span>

                <span className="font-medium">
                  {value}
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{
                    width: `${
                      total
                        ? (value /
                            total) *
                          100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          )
        )}

        {Object.keys(data).length ===
          0 && <Empty />}
      </div>
    </Panel>
  );
}

function Empty() {
  return (
    <p className="text-sm text-muted-foreground">
      No data available.
    </p>
  );
}