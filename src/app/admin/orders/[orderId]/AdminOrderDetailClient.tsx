"use client";

import {
  ArrowLeft,
  Check,
  Clock,
  Package,
  Truck,
  User,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { useEffect, useState } from "react";

type Product = {
  id: string;
  name: string;
  image_url: string | null;
};

type OrderItem = {
  id: string;
  quantity: number;
  price: number;
  products: Product | null;
};

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
};

type StatusHistory = {
  id: string;
  status: string;
  note: string | null;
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
  customers: Customer | null;
  order_items: OrderItem[];
  statusHistory: StatusHistory[];
};

type ApiResponse = {
  success?: boolean;
  order?: Order;
  error?: string;
};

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

function formatDate(value: string | null | undefined) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatDateOnly(value: string | null | undefined) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatPrice(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function getStatusLabel(status: string) {
  return statusLabels[status] ?? status.replaceAll("_", " ");
}

function getStatusClasses(status: string) {
  switch (status) {
    case "DELIVERED":
      return "bg-green-100 text-green-700";

    case "CANCELLED":
      return "bg-red-100 text-red-700";

    case "DELAYED":
      return "bg-orange-100 text-orange-700";

    case "OUT_FOR_DELIVERY":
      return "bg-blue-100 text-blue-700";

    default:
      return "bg-muted text-muted-foreground";
  }
}

function calculateTotal(items: OrderItem[]) {
  return items.reduce(
    (total, item) =>
      total +
      Number(item.price) * Number(item.quantity),
    0
  );
}

export default function AdminOrderDetailClient({
  orderId,
}: {
  orderId: string;
}) {
  const router = useRouter();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadOrder() {
      try {
        setLoading(true);
        setError("");

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.access_token) {
          throw new Error(
            "Your admin session has expired. Please log in again."
          );
        }

        const response = await fetch(
          `/api/admin/orders/${orderId}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
          }
        );

        const data: ApiResponse =
          await response.json();

        if (!response.ok || !data.success || !data.order) {
          throw new Error(
            data.error || "Failed to load order."
          );
        }

        if (!cancelled) {
          setOrder(data.order);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load order."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    if (orderId) {
      loadOrder();
    }

    return () => {
      cancelled = true;
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl p-6">
        <div className="flex min-h-[400px] items-center justify-center">
          <div className="text-sm text-muted-foreground">
            Loading order...
          </div>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-7xl p-6">
        <button
          type="button"
          onClick={() => router.push("/admin/orders")}
          className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </button>

        <div className="rounded-xl border border-red-200 bg-red-50 p-6">
          <h1 className="text-lg font-semibold text-red-800">
            Unable to load order
          </h1>

          <p className="mt-2 text-sm text-red-700">
            {error || "Order not found."}
          </p>
        </div>
      </div>
    );
  }

  const customer = order.customers;
  const items = order.order_items ?? [];
  const total = calculateTotal(items);

  return (
    <div className="mx-auto max-w-7xl p-6">
      {/* Header */}
      <div className="mb-6">
        <button
          type="button"
          onClick={() => router.push("/admin/orders")}
          className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </button>

        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold">
                {order.order_number}
              </h1>

              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusClasses(
                  order.order_status
                )}`}
              >
                {getStatusLabel(order.order_status)}
              </span>
            </div>

            <p className="mt-1 text-sm text-muted-foreground">
              Placed on {formatDate(order.order_date)}
            </p>
          </div>

          <div className="text-left md:text-right">
            <p className="text-sm text-muted-foreground">
              Order Total
            </p>

            <p className="text-2xl font-semibold">
              {formatPrice(total)}
            </p>
          </div>
        </div>
      </div>

      {/* Main grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left */}
        <div className="space-y-6 lg:col-span-2">
          {/* Customer */}
          <section className="rounded-xl border bg-card p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-lg bg-muted p-2">
                <User className="h-5 w-5" />
              </div>

              <div>
                <h2 className="font-semibold">
                  Customer
                </h2>

                <p className="text-sm text-muted-foreground">
                  Customer information
                </p>
              </div>
            </div>

            {customer ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">
                    Name
                  </p>

                  <p className="mt-1 font-medium">
                    {customer.name}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    Phone
                  </p>

                  <p className="mt-1 font-medium">
                    {customer.phone}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    Email
                  </p>

                  <p className="mt-1 font-medium">
                    {customer.email}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    Customer ID
                  </p>

                  <p className="mt-1 break-all font-mono text-xs">
                    {customer.id}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Customer information unavailable.
              </p>
            )}
          </section>

          {/* Products */}
          <section className="rounded-xl border bg-card p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-lg bg-muted p-2">
                <Package className="h-5 w-5" />
              </div>

              <div>
                <h2 className="font-semibold">
                  Products
                </h2>

                <p className="text-sm text-muted-foreground">
                  Items included in this order
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {items.map((item) => {
                const product = item.products;

                return (
                  <div
                    key={item.id}
                    className="flex gap-4 rounded-lg border p-4"
                  >
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                      {product?.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package className="h-6 w-6 text-muted-foreground" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-medium">
                        {product?.name ??
                          "Unknown Product"}
                      </h3>

                      <p className="mt-1 text-sm text-muted-foreground">
                        Quantity: {item.quantity}
                      </p>

                      <p className="mt-1 text-sm text-muted-foreground">
                        {formatPrice(
                          Number(item.price)
                        )}{" "}
                        each
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="font-medium">
                        {formatPrice(
                          Number(item.price) *
                            Number(item.quantity)
                        )}
                      </div>

                      <div className="mt-1 text-xs text-muted-foreground">
                        {formatPrice(
                          Number(item.price)
                        )}{" "}
                        each
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex justify-end border-t pt-4">
              <div className="flex items-center gap-8">
                <span className="text-sm text-muted-foreground">
                  Total
                </span>

                <span className="text-lg font-semibold">
                  {formatPrice(total)}
                </span>
              </div>
            </div>
          </section>

          {/* Status History */}
          <section className="rounded-xl border bg-card p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-lg bg-muted p-2">
                <Clock className="h-5 w-5" />
              </div>

              <div>
                <h2 className="font-semibold">
                  Order Timeline
                </h2>

                <p className="text-sm text-muted-foreground">
                  Complete status history
                </p>
              </div>
            </div>

            {order.statusHistory?.length ? (
              <div className="space-y-0">
                {order.statusHistory.map(
                  (history, index) => (
                    <div
                      key={history.id}
                      className="relative flex gap-4"
                    >
                      {index <
                        order.statusHistory.length -
                          1 && (
                        <div className="absolute left-[15px] top-8 h-full w-px bg-border" />
                      )}

                      <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-background">
                        <Check className="h-4 w-4" />
                      </div>

                      <div className="pb-6">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">
                            {getStatusLabel(
                              history.status
                            )}
                          </span>

                          <span className="text-xs text-muted-foreground">
                            {formatDate(
                              history.created_at
                            )}
                          </span>
                        </div>

                        {history.note && (
                          <p className="mt-1 text-sm text-muted-foreground">
                            {history.note}
                          </p>
                        )}
                      </div>
                    </div>
                  )
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No status history available.
              </p>
            )}
          </section>
        </div>

        {/* Right */}
        <div className="space-y-6">
          {/* Order Information */}
          <section className="rounded-xl border bg-card p-6">
            <h2 className="mb-5 font-semibold">
              Order Information
            </h2>

            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  Payment Status
                </p>

                <p className="mt-1 font-medium">
                  {order.payment_status}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Expected Delivery
                </p>

                <p className="mt-1 font-medium">
                  {formatDateOnly(
                    order.expected_delivery
                  )}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Courier
                </p>

                <p className="mt-1 font-medium">
                  {order.courier || "—"}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Tracking Number
                </p>

                <p className="mt-1 break-all font-mono text-sm">
                  {order.tracking_number || "—"}
                </p>
              </div>
            </div>
          </section>

          {/* Delivery */}
          <section className="rounded-xl border bg-card p-6">
            <div className="mb-4 flex items-center gap-3">
              <Truck className="h-5 w-5" />

              <h2 className="font-semibold">
                Delivery Address
              </h2>
            </div>

            <p className="whitespace-pre-line text-sm leading-6 text-muted-foreground">
              {order.delivery_address ||
                "No delivery address available."}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}