"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  Package,
  Search,
  Truck,
  Upload,
} from "lucide-react";

import {
  ChangeEvent,
  FormEvent,
  useState,
} from "react";
import Link from "next/link";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

type Product = {
  id: string;
  name: string;
  slug?: string;
  category?: string;
  description?: string;
  price?: number;
  image_url?: string | null;
  how_to_use?: string | null;
  usage_frequency?: string | null;
  ingredients?: string | null;
  benefits?: string | null;
  allergen_information?: string | null;
  warnings?: string | null;
  precautions?: string | null;
};

type OrderItem = {
  id: string;
  quantity: number;
  price: number;
  productId: string;
  product: Product | null;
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

  customer: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };

  items: OrderItem[];

  statusHistory: StatusHistory[];
};

type ApiResponse = {
  success: boolean;
  error?: string;
  order?: Order;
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

const supportIssues = [
  {
    value: "DAMAGED_PRODUCT",
    label: "Product arrived damaged",
  },
  {
    value: "WRONG_PRODUCT",
    label: "Wrong product received",
  },
  {
    value: "MISSING_PRODUCT",
    label: "Product is missing",
  },
  {
    value: "ORDER_NOT_RECEIVED",
    label: "Order not received",
  },
  {
    value: "DELIVERY_ISSUE",
    label: "Delivery issue",
  },
  {
    value: "REFUND",
    label: "Refund issue",
  },
  {
    value: "RETURN",
    label: "Return request",
  },
  {
    value: "OTHER",
    label: "Other issue",
  },
];

function formatDate(date: string | null) {
  if (!date) return "Not available";

  return new Date(date).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  );
}

function formatPrice(price: number) {
  return `₹${price.toLocaleString("en-IN")}`;
}

function calculateOrderTotal(order: Order) {
  return order.items.reduce(
    (total, item) =>
      total + Number(item.price) * item.quantity,
    0
  );
}

export default function TrackPage() {
  const [lookupValue, setLookupValue] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [order, setOrder] =
    useState<Order | null>(null);

  async function handleLookup(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const value = lookupValue.trim();

    if (!value) {
      setError(
        "Please enter an order number or phone number."
      );
      return;
    }

    setLoading(true);
    setError("");
    setOrder(null);

    // Determine whether the input is a phone number
    // or an order number.
    const isPhone = /^\d{10}$/.test(value);

    const payload = isPhone
      ? {
          phone: value,
        }
      : {
          orderNumber: value.toUpperCase(),
        };

    try {
      const response = await fetch(
        "/api/orders/lookup",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data: ApiResponse =
        await response.json();

      if (!response.ok || !data.success) {
        setError(
          data.error ||
            "Unable to find your order."
        );
        return;
      }

      if (!data.order) {
        setError(
          "Order information could not be retrieved."
        );
        return;
      }

      setOrder(data.order);
    } catch (error) {
      console.error(
        "Order lookup failed:",
        error
      );

      setError(
        "Something went wrong while looking up your order."
      );
    } finally {
      setLoading(false);
    }
  }

  function resetSearch() {
    setOrder(null);
    setLookupValue("");
    setError("");
  }

  return (
    <main className="flex min-h-screen flex-col bg-atmosphere">
      <SiteHeader />

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        {!order ? (
          <div className="mx-auto max-w-lg animate-fade-up">
            <div className="mb-8">
              <p className="text-sm font-medium text-primary">
                Order tracking
              </p>
              <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
                Find your order
              </h1>
              <p className="mt-3 text-muted-foreground leading-7">
                Enter your order number or the phone number used at checkout.
              </p>
            </div>

            <form
              onSubmit={handleLookup}
              className="flex flex-col gap-5 rounded-2xl border border-border/70 bg-card p-6 shadow-[0_20px_50px_-40px_oklch(0.35_0.05_220_/_0.4)]"
            >
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="lookup"
                  className="text-sm font-medium"
                >
                  Order number or phone number
                </label>

                <Input
                  id="lookup"
                  value={lookupValue}
                  onChange={(event) =>
                    setLookupValue(event.target.value)
                  }
                  placeholder="MM000005 or 9876500004"
                  autoComplete="off"
                  className="h-12"
                />

                <p className="text-xs text-muted-foreground">
                  Use either your order number or the registered phone number.
                </p>
              </div>

              {error && (
                <div className="rounded-lg border border-destructive/25 bg-destructive/10 p-3 text-sm text-destructive">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                className="h-12 w-full"
                disabled={loading}
              >
                {loading ? (
                  "Searching..."
                ) : (
                  <>
                    <Search className="size-4" />
                    Find my order
                  </>
                )}
              </Button>
            </form>

            <div className="mt-8 flex flex-col gap-2 text-sm text-muted-foreground">
              <p>Need something else?</p>
              <div className="flex flex-wrap gap-4">
                <Link
                  href="/support"
                  className="font-medium text-primary hover:underline"
                >
                  AI support
                </Link>
                <Link
                  href="/support/ticket"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  Track support ticket
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <OrderDetails
            order={order}
            onReset={resetSearch}
          />
        )}
      </div>

      <SiteFooter />
    </main>
  );
}

function OrderDetails({
  order,
  onReset,
}: {
  order: Order;
  onReset: () => void;
}) {
  const [supportOpen, setSupportOpen] =
    useState(false);

  const [issueType, setIssueType] =
    useState("");

  const [subject, setSubject] =
    useState("");

  const [description, setDescription] =
    useState("");

  const [productId, setProductId] =
    useState("");

  const [supportStep, setSupportStep] =
    useState<"issue" | "details" | "success">(
      "issue"
    );

  const [ticketNumber, setTicketNumber] =
    useState("");

  const [ticketError, setTicketError] =
    useState("");

  const [ticketLoading, setTicketLoading] =
    useState(false);

  const [evidenceFile, setEvidenceFile] =
    useState<File | null>(null);

  const [evidencePreview, setEvidencePreview] =
    useState<string | null>(null);

  const [uploadLoading, setUploadLoading] =
    useState(false);

  const [attachmentError, setAttachmentError] =
    useState("");

  function openSupport() {
    setSupportOpen(true);
    setSupportStep("issue");
    setIssueType("");
    setSubject("");
    setDescription("");
    setProductId("");
    setTicketNumber("");
    setTicketError("");
    setEvidenceFile(null);
    setEvidencePreview(null);
    setAttachmentError("");
  }

  function closeSupport() {
    setSupportOpen(false);
  }

  function handleEvidenceChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file =
      event.target.files?.[0];

    if (!file) {
      setEvidenceFile(null);
      setEvidencePreview(null);
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setAttachmentError(
        "Only JPG, PNG, and WebP images are allowed."
      );
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setAttachmentError(
        "Image must be smaller than 5 MB."
      );
      return;
    }

    setAttachmentError("");
    setEvidenceFile(file);

    const previewUrl =
      URL.createObjectURL(file);

    setEvidencePreview(previewUrl);
  }

  async function submitSupportTicket() {
    if (
      !issueType ||
      !subject.trim() ||
      !description.trim()
    ) {
      setTicketError(
        "Please complete all required fields."
      );
      return;
    }

    if (description.trim().length < 10) {
      setTicketError(
        "Please provide at least 10 characters describing the issue."
      );
      return;
    }

    setTicketLoading(true);
    setTicketError("");

    try {
      const response = await fetch(
        "/api/support/tickets",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            orderNumber:
              order.orderNumber,
            phone: order.customer.phone,
            issueType,
            subject:
              subject.trim(),
            description:
              description.trim(),
            productId:
              productId || null,
          }),
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        setTicketError(
          data.error ||
            "Unable to create support ticket."
        );
        return;
      }

      const receivedTicketNumber =
        data.ticketNumber ??
        data.ticket?.ticketNumber;

      if (!receivedTicketNumber) {
        setTicketError(
          "Ticket was created but the ticket number could not be retrieved."
        );
        return;
      }

      setTicketNumber(
        receivedTicketNumber
      );

      // Upload evidence after ticket creation
      if (evidenceFile) {
        setUploadLoading(true);

        const formData =
          new FormData();

        formData.append(
          "ticketId",
          data.ticket?.id
        );

        formData.append(
          "orderNumber",
          order.orderNumber
        );

        formData.append(
          "phone",
          order.customer.phone
        );

        formData.append(
          "file",
          evidenceFile
        );

        const uploadResponse =
          await fetch(
            "/api/support/tickets/attachments",
            {
              method: "POST",
              body: formData,
            }
          );

        const uploadData =
          await uploadResponse.json();

        if (!uploadResponse.ok) {
          setAttachmentError(
            uploadData.error ||
              "Ticket was created, but the evidence upload failed."
          );
        }

        setUploadLoading(false);
      }

      setSupportStep("success");
    } catch (error) {
      console.error(
        "Support ticket submission failed:",
        error
      );

      setTicketError(
        "Something went wrong while creating the support ticket."
      );
    } finally {
      setTicketLoading(false);
      setUploadLoading(false);
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="ghost" onClick={onReset}>
          <ArrowLeft className="size-4" />
          Search another order
        </Button>

        <Button variant="outline" asChild>
          <Link href="/support/ticket">Track support ticket</Link>
        </Button>
      </div>

      <div className="mb-8 animate-fade-up">
        <p className="text-sm text-muted-foreground">
          Welcome back,{" "}
          <span className="font-medium text-foreground">
            {order.customer.name}
          </span>
        </p>

        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-3xl font-semibold tracking-tight">
              Order {order.orderNumber}
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              Placed on {formatDate(order.orderDate)}
            </p>
          </div>

          <Badge className="w-fit">
            {statusLabels[order.orderStatus] || order.orderStatus}
          </Badge>
        </div>
      </div>

      {/* Status */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <div className="mb-6 flex items-center gap-3">
            <Truck className="h-5 w-5 text-primary" />

            <div>
              <h2 className="font-semibold">
                Delivery Status
              </h2>

              <p className="text-sm text-muted-foreground">
                {statusLabels[
                  order.orderStatus
                ] ||
                  order.orderStatus}
              </p>
            </div>
          </div>

          {order.statusHistory.length > 0 ? (
            <div className="relative ml-3 border-l-2 pl-8">
              {order.statusHistory.map(
                (history, index) => {
                  const isLast =
                    index ===
                    order.statusHistory.length -
                      1;

                  return (
                    <div
                      key={history.id}
                      className={`relative ${
                        isLast
                          ? ""
                          : "pb-8"
                      }`}
                    >
                      <div
                        className={`absolute -left-[42px] flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                          isLast
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-muted bg-background"
                        }`}
                      >
                        {isLast ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <div className="h-2 w-2 rounded-full bg-muted-foreground" />
                        )}
                      </div>

                      <div>
                        <p className="font-medium">
                          {statusLabels[
                            history.status
                          ] ||
                            history.status}
                        </p>

                        {history.note && (
                          <p className="mt-1 text-sm text-muted-foreground">
                            {history.note}
                          </p>
                        )}

                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatDate(
                            history.created_at
                          )}
                        </p>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No status history available.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Main grid */}
      <div className="grid gap-6 lg:grid-cols-[1fr_350px]">
        {/* Products */}
        <Card>
          <CardContent className="p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">
                  Items in Your Order
                </h2>

                <p className="text-sm text-muted-foreground">
                  {order.items.length}{" "}
                  {order.items.length ===
                  1
                    ? "item"
                    : "items"}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {order.items.map(
                (item) => (
                  <div
                    key={item.id}
                    className="flex gap-4 rounded-lg border p-4"
                  >
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                      {item.product
                        ?.image_url ? (
                        <img
                          src={
                            item
                              .product
                              .image_url
                          }
                          alt={
                            item
                              .product
                              .name
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package className="h-8 w-8 text-muted-foreground" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-medium">
                        {item.product
                          ?.name ||
                          "Product"}
                      </h3>

                      <p className="mt-1 text-sm text-muted-foreground">
                        Quantity:{" "}
                        {item.quantity}
                      </p>

                      <p className="mt-1 text-sm font-medium">
                        {formatPrice(
                          Number(
                            item.price
                          )
                        )}
                      </p>
                    </div>
                  </div>
                )
              )}
            </div>

            <div className="mt-6 flex items-center justify-between border-t pt-5">
              <span className="font-semibold">
                Order Total
              </span>

              <span className="text-xl font-bold">
                {formatPrice(
                  calculateOrderTotal(
                    order
                  )
                )}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Order info */}
          <Card>
            <CardContent className="p-6">
              <h2 className="mb-4 font-semibold">
                Order Information
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">
                    Order Number
                  </span>

                  <span className="font-medium">
                    {order.orderNumber}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">
                    Payment
                  </span>

                  <span className="font-medium">
                    {order.paymentStatus}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">
                    Courier
                  </span>

                  <span className="font-medium">
                    {order.courier ||
                      "Not available"}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">
                    Tracking
                  </span>

                  <span className="font-medium">
                    {order.trackingNumber ||
                      "Not available"}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">
                    Expected Delivery
                  </span>

                  <span className="font-medium">
                    {formatDate(
                      order.expectedDelivery
                    )}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Address */}
          <Card>
            <CardContent className="p-6">
              <h2 className="mb-3 font-semibold">
                Delivery Address
              </h2>

              <p className="text-sm leading-6 text-muted-foreground">
                {order.deliveryAddress ||
                  "Address not available"}
              </p>
            </CardContent>
          </Card>

          {/* Support */}
          <Card>
            <CardContent className="p-6">
              <h2 className="font-semibold">
                Need Help?
              </h2>

              <p className="mt-2 text-sm text-muted-foreground">
                Report a damaged product,
                missing item, delivery issue,
                refund problem, or another
                concern.
              </p>

              <Button
                className="mt-4 w-full"
                onClick={openSupport}
              >
                Report an Issue
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>

              <Button
                variant="link"
                asChild
                className="mt-2 w-full"
              >
                <a href="/support/ticket">
                  Track Existing Ticket
                  <ExternalLink className="ml-2 h-3 w-3" />
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Support Dialog */}
      <Dialog
        open={supportOpen}
        onOpenChange={setSupportOpen}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {supportStep ===
              "success"
                ? "Support Ticket Created"
                : "Report an Issue"}
            </DialogTitle>
          </DialogHeader>

          {/* STEP 1 */}
          {supportStep ===
            "issue" && (
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">
                  What went wrong with
                  your order?
                </p>
              </div>

              <div className="grid gap-2">
                {supportIssues.map(
                  (issue) => (
                    <button
                      key={
                        issue.value
                      }
                      type="button"
                      onClick={() => {
                        setIssueType(
                          issue.value
                        );
                        setSupportStep(
                          "details"
                        );
                      }}
                      className="rounded-lg border p-3 text-left text-sm transition hover:border-primary hover:bg-primary/5"
                    >
                      {
                        issue.label
                      }
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {supportStep ===
            "details" && (
            <div className="space-y-5">
              <div>
                <p className="text-sm text-muted-foreground">
                  Provide details so
                  our support team can
                  help you.
                </p>
              </div>

              {/* Product */}
              {order.items.length >
                0 && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Related Product
                  </label>

                  <select
                    value={productId}
                    onChange={(event) =>
                      setProductId(
                        event.target
                          .value
                      )
                    }
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                  >
                    <option value="">
                      Select a product
                    </option>

                    {order.items.map(
                      (item) => (
                        <option
                          key={
                            item.productId
                          }
                          value={
                            item.productId
                          }
                        >
                          {item.product
                            ?.name ||
                            "Product"}
                        </option>
                      )
                    )}
                  </select>
                </div>
              )}

              {/* Subject */}
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Subject
                </label>

                <Input
                  value={subject}
                  onChange={(event) =>
                    setSubject(
                      event.target
                        .value
                    )
                  }
                  placeholder="Briefly describe the issue"
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Description
                </label>

                <Textarea
                  value={description}
                  onChange={(event) =>
                    setDescription(
                      event.target
                        .value
                    )
                  }
                  placeholder="Tell us what happened..."
                  rows={5}
                />
              </div>

              {/* Evidence */}
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Evidence / Photo
                  <span className="ml-1 font-normal text-muted-foreground">
                    (optional)
                  </span>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed p-4 transition hover:bg-muted/50">
                  <Upload className="h-5 w-5 text-muted-foreground" />

                  <div>
                    <p className="text-sm font-medium">
                      Upload image
                    </p>

                    <p className="text-xs text-muted-foreground">
                      JPG, PNG or WebP,
                      max 5 MB
                    </p>
                  </div>

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={
                      handleEvidenceChange
                    }
                  />
                </label>

                {evidencePreview && (
                  <div className="overflow-hidden rounded-lg border">
                    <img
                      src={
                        evidencePreview
                      }
                      alt="Evidence preview"
                      className="max-h-64 w-full object-contain"
                    />
                  </div>
                )}

                {evidenceFile && (
                  <p className="text-xs text-muted-foreground">
                    Selected:{" "}
                    {
                      evidenceFile.name
                    }
                  </p>
                )}

                {attachmentError && (
                  <p className="text-sm text-red-600">
                    {
                      attachmentError
                    }
                  </p>
                )}
              </div>

              {/* Error */}
              {ticketError && (
                <div className="rounded-lg border border-destructive/25 bg-destructive/10 p-3 text-sm text-destructive">
                  {ticketError}
                </div>
              )}

              {/* Buttons */}
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setSupportStep(
                      "issue"
                    )
                  }
                  disabled={
                    ticketLoading ||
                    uploadLoading
                  }
                >
                  Back
                </Button>

                <Button
                  type="button"
                  className="flex-1"
                  onClick={
                    submitSupportTicket
                  }
                  disabled={
                    ticketLoading ||
                    uploadLoading
                  }
                >
                  {ticketLoading ||
                  uploadLoading
                    ? uploadLoading
                      ? "Uploading Evidence..."
                      : "Creating Ticket..."
                    : "Submit Issue"}
                </Button>
              </div>
            </div>
          )}

          {/* SUCCESS */}
          {supportStep ===
            "success" && (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-500/10">
                <Check className="size-7 text-emerald-600" />
              </div>

              <div>
                <h3 className="text-lg font-semibold">
                  Your support ticket
                  has been created.
                </h3>

                <p className="mt-2 text-sm text-muted-foreground">
                  Our support team will
                  review your issue and
                  get back to you.
                </p>
              </div>

              <div className="rounded-lg border bg-muted/30 p-4">
                <p className="text-xs text-muted-foreground">
                  Ticket Number
                </p>

                <p className="mt-1 text-xl font-bold">
                  {ticketNumber}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <Button
                  asChild
                >
                  <a href="/support/ticket">
                    Track Support Ticket
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </a>
                </Button>

                <Button
                  variant="outline"
                  onClick={
                    closeSupport
                  }
                >
                  Done
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}