"use client";

import {
  Eye,
  Package,
  Search,
  Truck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { supabase } from "@/lib/supabase/client";

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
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
  customers: Customer | null;
  total: number;
};

type ApiResponse = {
  success?: boolean;
  orders?: Order[];
  error?: string;
};

const statusOptions = [
  "ALL",
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "DELAYED",
  "CANCELLED",
];

function label(value: string) {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (character) =>
      character.toUpperCase()
    );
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

function formatPrice(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

function statusClass(status: string) {
  if (status === "DELIVERED") {
    return "bg-green-100 text-green-700";
  }

  if (
    status === "CANCELLED" ||
    status === "DELAYED"
  ) {
    return "bg-red-100 text-red-700";
  }

  if (
    status === "OUT_FOR_DELIVERY" ||
    status === "IN_TRANSIT"
  ) {
    return "bg-blue-100 text-blue-700";
  }

  return "bg-muted text-muted-foreground";
}

export default function AdminOrdersPage() {
  const router = useRouter();

  const [orders, setOrders] =
    useState<Order[]>([]);

  const [search, setSearch] =
    useState("");

  const [status, setStatus] =
    useState("ALL");

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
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
          sessionData.session?.access_token;

        if (!token) {
          throw new Error(
            "Admin session expired. Please log in again."
          );
        }

        const response = await fetch(
          "/api/admin/orders",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const result: ApiResponse =
          await response.json();

        if (!response.ok) {
          throw new Error(
            result.error ||
              "Failed to load orders."
          );
        }

        if (!cancelled) {
          setOrders(
            result.orders || []
          );
        }
      } catch (error) {
        if (!cancelled) {
          setError(
            error instanceof Error
              ? error.message
              : "Failed to load orders."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void initialize();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredOrders =
    useMemo(() => {
      const query =
        search.trim().toLowerCase();

      return orders.filter((order) => {
        const matchesStatus =
          status === "ALL" ||
          order.order_status ===
            status;

        if (!matchesStatus) {
          return false;
        }

        if (!query) {
          return true;
        }

        return (
          order.order_number
            .toLowerCase()
            .includes(query) ||
          order.customers?.name
            ?.toLowerCase()
            .includes(query) ||
          order.customers?.email
            ?.toLowerCase()
            .includes(query) ||
          order.customers?.phone
            ?.toLowerCase()
            .includes(query) ||
          order.tracking_number
            ?.toLowerCase()
            .includes(query)
        );
      });
    }, [orders, search, status]);

  if (loading) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Loading orders...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">
            Orders
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Search and manage customer orders.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2">
          <Package className="h-4 w-4 text-muted-foreground" />

          <span className="text-sm">
            {orders.length} orders
          </span>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-[1fr_220px]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

          <input
            value={search}
            onChange={(event) =>
              setSearch(
                event.target.value
              )
            }
            placeholder="Search order, customer, email, phone or tracking..."
            className="h-10 w-full rounded-lg border bg-background pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <select
          value={status}
          onChange={(event) =>
            setStatus(
              event.target.value
            )
          }
          className="h-10 rounded-lg border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          {statusOptions.map(
            (option) => (
              <option
                key={option}
                value={option}
              >
                {option === "ALL"
                  ? "All statuses"
                  : label(option)}
              </option>
            )
          )}
        </select>
      </div>

      <div className="rounded-xl border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="px-5 py-3 text-left font-medium">
                  Order
                </th>

                <th className="px-5 py-3 text-left font-medium">
                  Customer
                </th>

                <th className="px-5 py-3 text-left font-medium">
                  Status
                </th>

                <th className="px-5 py-3 text-left font-medium">
                  Payment
                </th>

                <th className="px-5 py-3 text-left font-medium">
                  Courier
                </th>

                <th className="px-5 py-3 text-left font-medium">
                  Date
                </th>

                <th className="px-5 py-3 text-right font-medium">
                  Total
                </th>

                <th className="px-5 py-3 text-right font-medium">
                  Action
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredOrders.length ===
              0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="p-10 text-center text-muted-foreground"
                  >
                    No orders found.
                  </td>
                </tr>
              ) : (
                filteredOrders.map(
                  (order) => (
                    <tr
                      key={order.id}
                      className="border-b last:border-0 hover:bg-muted/20"
                    >
                      <td className="px-5 py-4">
                        <button
                          onClick={() =>
                            router.push(
                              `/admin/orders/${order.id}`
                            )
                          }
                          className="font-medium hover:underline"
                        >
                          {
                            order.order_number
                          }
                        </button>
                      </td>

                      <td className="px-5 py-4">
                        <div className="font-medium">
                          {order.customers
                            ?.name ||
                            "Unknown"}
                        </div>

                        <div className="mt-1 text-xs text-muted-foreground">
                          {order.customers
                            ?.email ||
                            "—"}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${statusClass(
                            order.order_status
                          )}`}
                        >
                          {label(
                            order.order_status
                          )}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className="text-xs">
                          {label(
                            order.payment_status
                          )}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          {order.courier && (
                            <Truck className="h-4 w-4 text-muted-foreground" />
                          )}

                          <div>
                            <div>
                              {order.courier ||
                                "—"}
                            </div>

                            {order.tracking_number && (
                              <div className="mt-1 text-xs text-muted-foreground">
                                {
                                  order.tracking_number
                                }
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-muted-foreground">
                        {formatDate(
                          order.order_date
                        )}
                      </td>

                      <td className="px-5 py-4 text-right font-medium">
                        {formatPrice(
                          Number(
                            order.total ||
                              0
                          )
                        )}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() =>
                            router.push(
                              `/admin/orders/${order.id}`
                            )
                          }
                          className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium hover:bg-muted"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  )
                )
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="text-xs text-muted-foreground">
        Showing{" "}
        {filteredOrders.length} of{" "}
        {orders.length} orders
      </div>
    </div>
  );
}