"use client";

import {
  ArrowLeft,
  CalendarDays,
  Check,
  Circle,
  CreditCard,
  MapPin,
  Package,
  Phone,
  Truck,
  User,
} from "lucide-react";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { supabase } from "@/lib/supabase/client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Product = {
  id: string;
  name: string;
  slug: string;
  category: string;
  imageUrl: string | null;
  currentPrice: number;
};

type OrderItem = {
  id: string;
  productId: string;
  quantity: number;
  price: number;
  product: Product | null;
};

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
};

type StatusHistory = {
  id: string;
  status: string;
  note: string | null;
  created_at: string;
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

  items: OrderItem[];

  total: number;

  statusHistory: StatusHistory[];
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

const statusOrder = [
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

function formatDate(
  date: string | null
) {
  if (!date) return "—";

  return new Date(date).toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
}

function formatDateTime(
  date: string | null
) {
  if (!date) return "—";

  return new Date(date).toLocaleString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );
}

function formatPrice(value: number) {
  return new Intl.NumberFormat(
    "en-IN",
    {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }
  ).format(value);
}

function getStatusClass(
  status: string
) {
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

export default function AdminOrderDetailPage() {
  const router = useRouter();
  const params = useParams();

  const orderId = params.orderId as string;

  const [order, setOrder] =
    useState<Order | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    if (!orderId) return;

    loadOrder();
  }, [orderId]);

  async function loadOrder() {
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

      const response = await fetch(
        `/api/admin/orders/${orderId}`,
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error ||
            "Unable to load order."
        );
      }

      setOrder(data.order);
    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load order."
      );
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[500px] items-center justify-center">
        <div className="text-sm text-muted-foreground">
          Loading order...
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="space-y-4">
        <Button
          variant="ghost"
          onClick={() =>
            router.push("/admin/orders")
          }
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Orders
        </Button>

        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-5 text-red-700">
            {error || "Order not found."}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Button
            variant="ghost"
            className="mb-3 -ml-3"
            onClick={() =>
              router.push("/admin/orders")
            }
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Orders
          </Button>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold">
              {order.orderNumber}
            </h1>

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

          <p className="mt-1 text-sm text-muted-foreground">
            Order placed{" "}
            {formatDate(order.orderDate)}
          </p>
        </div>
      </div>

      {/* ORDER SUMMARY */}

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-primary/10 p-2">
                <Package className="h-5 w-5 text-primary" />
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Order Status
                </p>

                <p className="font-medium">
                  {statusLabels[
                    order.orderStatus
                  ] ||
                    order.orderStatus}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-primary/10 p-2">
                <CreditCard className="h-5 w-5 text-primary" />
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Payment
                </p>

                <p className="font-medium">
                  {order.paymentStatus}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-primary/10 p-2">
                <CalendarDays className="h-5 w-5 text-primary" />
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Expected Delivery
                </p>

                <p className="font-medium">
                  {formatDate(
                    order.expectedDelivery
                  )}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-primary/10 p-2">
                <Package className="h-5 w-5 text-primary" />
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Order Total
                </p>

                <p className="font-medium">
                  {formatPrice(order.total)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* MAIN COLUMN */}

        <div className="space-y-6 lg:col-span-2">
          {/* PRODUCTS */}

          <Card>
            <CardHeader>
              <CardTitle>
                Products
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              {order.items.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No products found.
                </p>
              ) : (
                order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-4 rounded-xl border p-4"
                  >
                    {/* IMAGE */}

                    <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                      {item.product?.imageUrl ? (
                        <img
                          src={
                            item.product.imageUrl
                          }
                          alt={
                            item.product.name
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package className="h-7 w-7 text-muted-foreground" />
                      )}
                    </div>

                    {/* DETAILS */}

                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {item.product?.name ||
                          "Unknown Product"}
                      </p>

                      <p className="mt-1 text-sm text-muted-foreground">
                        {item.product?.category ||
                          "—"}
                      </p>

                      <div className="mt-2 flex flex-wrap gap-4 text-sm">
                        <span>
                          Qty:{" "}
                          <strong>
                            {item.quantity}
                          </strong>
                        </span>

                        <span>
                          Unit Price:{" "}
                          <strong>
                            {formatPrice(
                              item.price
                            )}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {/* ITEM TOTAL */}

                    <div className="text-right">
                      <p className="font-semibold">
                        {formatPrice(
                          item.price *
                            Number(
                              item.quantity
                            )
                        )}
                      </p>
                    </div>
                  </div>
                ))
              )}

              <div className="flex justify-between border-t pt-4">
                <span className="font-medium">
                  Total
                </span>

                <span className="text-lg font-semibold">
                  {formatPrice(order.total)}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* STATUS HISTORY */}

          <Card>
            <CardHeader>
              <CardTitle>
                Order Status Timeline
              </CardTitle>
            </CardHeader>

            <CardContent>
              {order.statusHistory.length ===
              0 ? (
                <p className="text-sm text-muted-foreground">
                  No status history available.
                </p>
              ) : (
                <div className="relative ml-2">
                  {order.statusHistory.map(
                    (history, index) => {
                      const isLast =
                        index ===
                        order.statusHistory
                          .length -
                          1;

                      return (
                        <div
                          key={history.id}
                          className="relative flex gap-4 pb-8 last:pb-0"
                        >
                          {/* LINE */}

                          {!isLast && (
                            <div className="absolute left-[9px] top-5 h-full w-px bg-border" />
                          )}

                          {/* DOT */}

                          <div className="relative z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-background">
                            {index ===
                            order.statusHistory
                              .length -
                              1 ? (
                              <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary">
                                <Check className="h-3 w-3 text-primary-foreground" />
                              </div>
                            ) : (
                              <div className="h-3 w-3 rounded-full border-2 border-primary bg-background" />
                            )}
                          </div>

                          {/* CONTENT */}

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                              <p className="font-medium">
                                {statusLabels[
                                  history.status
                                ] ||
                                  history.status}
                              </p>

                              <p className="text-xs text-muted-foreground">
                                {formatDateTime(
                                  history.created_at
                                )}
                              </p>
                            </div>

                            {history.note && (
                              <p className="mt-1 text-sm text-muted-foreground">
                                {history.note}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* SIDEBAR */}

        <div className="space-y-6">
          {/* CUSTOMER */}

          <Card>
            <CardHeader>
              <CardTitle>
                Customer
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              {order.customer ? (
                <>
                  <div className="flex items-start gap-3">
                    <User className="mt-0.5 h-4 w-4 text-muted-foreground" />

                    <div>
                      <p className="font-medium">
                        {order.customer.name}
                      </p>

                      <p className="text-sm text-muted-foreground">
                        {order.customer.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-muted-foreground" />

                    <p className="text-sm">
                      {order.customer.phone}
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Customer information unavailable.
                </p>
              )}
            </CardContent>
          </Card>

          {/* DELIVERY */}

          <Card>
            <CardHeader>
              <CardTitle>
                Delivery
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 text-muted-foreground" />

                <div>
                  <p className="text-xs text-muted-foreground">
                    Delivery Address
                  </p>

                  <p className="mt-1 text-sm">
                    {order.deliveryAddress ||
                      "—"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Truck className="mt-0.5 h-4 w-4 text-muted-foreground" />

                <div>
                  <p className="text-xs text-muted-foreground">
                    Courier
                  </p>

                  <p className="mt-1 text-sm font-medium">
                    {order.courier || "—"}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Tracking Number
                </p>

                <p className="mt-1 break-all text-sm font-medium">
                  {order.trackingNumber ||
                    "No tracking number"}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Expected Delivery
                </p>

                <p className="mt-1 text-sm font-medium">
                  {formatDate(
                    order.expectedDelivery
                  )}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* ORDER INFO */}

          <Card>
            <CardHeader>
              <CardTitle>
                Order Information
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">
                  Order ID
                </span>

                <span className="max-w-[180px] break-all text-right font-mono text-xs">
                  {order.id}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">
                  Created
                </span>

                <span className="text-right">
                  {formatDateTime(
                    order.createdAt
                  )}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">
                  Last Updated
                </span>

                <span className="text-right">
                  {formatDateTime(
                    order.updatedAt
                  )}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}