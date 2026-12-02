"use client";

import {
  CalendarDays,
  ChevronRight,
  Loader2,
  Package,
  Search,
  Truck,
  User,
} from "lucide-react";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { supabase } from "@/lib/supabase/client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
};

type Order = {
  id: string;
  orderNumber: string;
  orderDate: string;
  paymentStatus: string;
  orderStatus: string;
  trackingNumber: string | null;
  courier: string | null;
  expectedDelivery: string | null;
  deliveryAddress: string | null;
  createdAt: string;
  updatedAt: string;
  customer: Customer | null;
  total: number;
};

const statuses = [
  { value: "ALL", label: "All Orders" },
  { value: "PROCESSING", label: "Processing" },
  { value: "PACKED", label: "Packed" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "IN_TRANSIT", label: "In Transit" },
  { value: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "DELAYED", label: "Delayed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const statusLabels: Record<string, string> = {
  PROCESSING: "Processing",
  PACKED: "Packed",
  SHIPPED: "Shipped",
  IN_TRANSIT: "In Transit",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  DELAYED: "Delayed",
  CANCELLED: "Cancelled",
};

function formatDate(date: string | null) {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatPrice(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function getStatusClass(status: string) {
  switch (status) {
    case "DELIVERED":
      return "bg-green-100 text-green-700 border-green-200";

    case "OUT_FOR_DELIVERY":
      return "bg-blue-100 text-blue-700 border-blue-200";

    case "IN_TRANSIT":
      return "bg-indigo-100 text-indigo-700 border-indigo-200";

    case "SHIPPED":
      return "bg-purple-100 text-purple-700 border-purple-200";

    case "PACKED":
      return "bg-cyan-100 text-cyan-700 border-cyan-200";

    case "PROCESSING":
      return "bg-yellow-100 text-yellow-700 border-yellow-200";

    case "DELAYED":
      return "bg-orange-100 text-orange-700 border-orange-200";

    case "CANCELLED":
      return "bg-red-100 text-red-700 border-red-200";

    default:
      return "bg-gray-100 text-gray-700 border-gray-200";
  }
}

export default function AdminOrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTimeout, setSearchTimeout] =
    useState<NodeJS.Timeout | null>(null);

  async function loadOrders(
    currentSearch = search,
    currentStatus = status
  ) {
    try {
      setLoading(true);
      setError("");

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        router.push("/admin/login");
        return;
      }

      const params = new URLSearchParams();

      if (currentSearch.trim()) {
        params.set("search", currentSearch.trim());
      }

      if (currentStatus !== "ALL") {
        params.set("status", currentStatus);
      }

      const response = await fetch(
        `/api/admin/orders?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Unable to load orders."
        );
      }

      setOrders(data.orders || []);
    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load orders."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  function handleSearchChange(
    value: string
  ) {
    setSearch(value);

    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    const timeout = setTimeout(() => {
      loadOrders(value, status);
    }, 400);

    setSearchTimeout(timeout);
  }

  function handleStatusChange(
    newStatus: string
  ) {
    setStatus(newStatus);
    loadOrders(search, newStatus);
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}

      <div>
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
            <Package className="h-5 w-5 text-primary" />
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Orders
            </h1>

            <p className="text-sm text-muted-foreground">
              View and manage customer orders.
            </p>
          </div>
        </div>
      </div>

      {/* SEARCH + FILTER */}

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                value={search}
                onChange={(e) =>
                  handleSearchChange(e.target.value)
                }
                placeholder="Search order number, customer, email or phone..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {statuses.map((item) => (
                <Button
                  key={item.value}
                  variant={
                    status === item.value
                      ? "default"
                      : "outline"
                  }
                  size="sm"
                  onClick={() =>
                    handleStatusChange(item.value)
                  }
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ERROR */}

      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4 text-sm text-red-700">
            {error}
          </CardContent>
        </Card>
      )}

      {/* LOADING */}

      {loading ? (
        <div className="flex min-h-[300px] items-center justify-center">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading orders...
          </div>
        </div>
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className="flex min-h-[250px] flex-col items-center justify-center text-center">
            <Package className="mb-3 h-10 w-10 text-muted-foreground" />

            <h3 className="font-medium">
              No orders found
            </h3>

            <p className="mt-1 text-sm text-muted-foreground">
              Try changing your search or status filter.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {/* RESULTS COUNT */}

          <div className="text-sm text-muted-foreground">
            {orders.length} order
            {orders.length !== 1 ? "s" : ""} found
          </div>

          {/* ORDER CARDS */}

          {orders.map((order) => (
            <Card
              key={order.id}
              className="cursor-pointer transition hover:border-primary/40 hover:shadow-sm"
              onClick={() =>
                router.push(
                  `/admin/orders/${order.id}`
                )
              }
            >
              <CardContent className="p-5">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  {/* LEFT */}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-semibold">
                        {order.orderNumber}
                      </span>

                      <Badge
                        variant="outline"
                        className={getStatusClass(
                          order.orderStatus
                        )}
                      >
                        {statusLabels[
                          order.orderStatus
                        ] ||
                          order.orderStatus}
                      </Badge>
                    </div>

                    <div className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2 lg:grid-cols-4">
                      {/* CUSTOMER */}

                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />

                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {order.customer?.name ||
                              "Unknown Customer"}
                          </p>

                          <p className="truncate">
                            {order.customer?.phone ||
                              "—"}
                          </p>
                        </div>
                      </div>

                      {/* DATE */}

                      <div className="flex items-center gap-2">
                        <CalendarDays className="h-4 w-4" />

                        <div>
                          <p className="font-medium text-foreground">
                            {formatDate(
                              order.orderDate
                            )}
                          </p>

                          <p>Order date</p>
                        </div>
                      </div>

                      {/* DELIVERY */}

                      <div className="flex items-center gap-2">
                        <Truck className="h-4 w-4" />

                        <div>
                          <p className="font-medium text-foreground">
                            {order.courier || "—"}
                          </p>

                          <p>
                            {order.trackingNumber ||
                              "No tracking"}
                          </p>
                        </div>
                      </div>

                      {/* TOTAL */}

                      <div>
                        <p className="font-medium text-foreground">
                          {formatPrice(order.total)}
                        </p>

                        <p>
                          Payment:{" "}
                          {order.paymentStatus}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT */}

                  <div className="flex items-center justify-between gap-4 lg:flex-col lg:items-end">
                    <div className="text-right text-sm">
                      <p className="text-muted-foreground">
                        Expected delivery
                      </p>

                      <p className="font-medium">
                        {formatDate(
                          order.expectedDelivery
                        )}
                      </p>
                    </div>

                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}