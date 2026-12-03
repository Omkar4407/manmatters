"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  FileImage,
  Loader2,
  Package,
  Save,
  User,
} from "lucide-react";

import { supabase } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

type Attachment = {
  id: string;
  fileName: string;
  fileType: string;
  createdAt: string;
  url: string | null;
};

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

  customer: {
    id: string;
    name: string;
    email: string;
    phone: string;
  } | null;

  order: {
    id: string;
    orderNumber: string;
    orderDate: string;
    paymentStatus: string;
    orderStatus: string;
    trackingNumber: string | null;
    courier: string | null;
    expectedDelivery: string | null;
    deliveryAddress: string | null;
  } | null;

  product: {
    id: string;
    name: string;
    category: string | null;
    price: number | null;
    imageUrl: string | null;
    description: string | null;
    howToUse: string | null;
  } | null;

  attachments: Attachment[];
};

const statusLabels: Record<string, string> = {
  OPEN: "Open",
  UNDER_REVIEW: "Under Review",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

const priorityLabels: Record<string, string> = {
  URGENT: "Urgent",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};

const issueLabels: Record<string, string> = {
  DAMAGED_PRODUCT: "Damaged Product",
  WRONG_PRODUCT: "Wrong Product",
  MISSING_PRODUCT: "Missing Product",
  ORDER_NOT_RECEIVED: "Order Not Received",
  DELIVERY_ISSUE: "Delivery Issue",
  REFUND: "Refund",
  RETURN: "Return",
  OTHER: "Other",
};

function formatDate(dateString: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(dateString));
}

function AdminTicketDetail() {
  const router = useRouter();
  const params = useParams();

  const ticketId = params.ticketId as string;

  const [ticket, setTicket] =
    useState<Ticket | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [adminNotes, setAdminNotes] =
    useState("");

  useEffect(() => {
    async function loadTicket() {
      setLoading(true);
      setError("");

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/admin/login");
        return;
      }

      const { data: adminProfile, error: profileError } =
        await supabase
          .from("admin_profiles")
          .select("id, role")
          .eq("id", user.id)
          .eq("role", "admin")
          .maybeSingle();

      if (profileError || !adminProfile) {
        await supabase.auth.signOut();
        router.replace("/admin/login");
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        await supabase.auth.signOut();
        router.replace("/admin/login");
        return;
      }

      const response = await fetch(
        `/api/admin/tickets/${ticketId}`,
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(
          result.error ||
            "Unable to load ticket."
        );
        setLoading(false);
        return;
      }

      const loadedTicket =
        result.ticket as Ticket;

      setTicket(loadedTicket);
      setStatus(loadedTicket.status);
      setPriority(loadedTicket.priority);
      setAdminNotes(
        loadedTicket.adminNotes ?? ""
      );

      setLoading(false);
    }

    if (ticketId) {
      loadTicket();
    }
  }, [router, ticketId]);

  async function saveChanges() {
    if (!ticket) {
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      router.replace("/admin/login");
      return;
    }

    const response = await fetch(
      `/api/admin/tickets/${ticket.id}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status,
          priority,
          adminNotes,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      setError(
        result.error ||
          "Unable to update ticket."
      );
      setSaving(false);
      return;
    }

    setTicket((previous) =>
      previous
        ? {
            ...previous,
            status,
            priority,
            adminNotes,
            updatedAt:
              result.ticket.updated_at ??
              previous.updatedAt,
            resolvedAt:
              result.ticket.resolved_at ??
              null,
          }
        : previous
    );

    setSuccess(
      "Ticket updated successfully."
    );

    setSaving(false);
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-muted/30 flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading ticket...
        </div>
      </main>
    );
  }

  if (!ticket) {
    return (
      <main className="min-h-screen bg-muted/30 flex items-center justify-center px-6">
        <Card className="w-full max-w-md">
          <CardContent className="py-10 text-center">
            <h2 className="text-lg font-semibold">
              Ticket unavailable
            </h2>

            <p className="mt-2 text-sm text-muted-foreground">
              {error ||
                "This support ticket could not be found."}
            </p>

            <Button
              className="mt-5"
              onClick={() =>
                router.push("/admin/tickets")
              }
            >
              Back to Tickets
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-muted/30">
      {/* Header */}
      <header className="border-b bg-background">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <div>
            <h1 className="text-lg font-semibold">
              Man Matters Admin
            </h1>

            <p className="text-xs text-muted-foreground">
              Customer Care Dashboard
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await supabase.auth.signOut();
              router.replace("/admin/login");
            }}
          >
            Logout
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">
        {/* Back */}
        <Link
          href="/admin/tickets"
          className="mb-6 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Tickets
        </Link>

        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-semibold">
                {ticket.ticketNumber}
              </span>

              <Badge variant="outline">
                {issueLabels[ticket.type] ??
                  ticket.type}
              </Badge>

              <Badge
                variant={
                  priority === "URGENT" ||
                  priority === "HIGH"
                    ? "destructive"
                    : "secondary"
                }
              >
                {priorityLabels[
                  priority
                ] ?? priority}
              </Badge>
            </div>

            <h2 className="mt-3 text-2xl font-bold">
              {ticket.subject}
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Created{" "}
              {formatDate(ticket.createdAt)}
            </p>
          </div>

          {status === "RESOLVED" ||
          status === "CLOSED" ? (
            <div className="flex items-center gap-2 rounded-lg border bg-background px-4 py-2 text-sm">
              <CheckCircle2 className="h-4 w-4" />
              {statusLabels[status]}
            </div>
          ) : null}
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-lg border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main */}
          <div className="space-y-6 lg:col-span-2">
            {/* Complaint */}
            <Card>
              <CardHeader>
                <CardTitle>
                  Customer Complaint
                </CardTitle>
              </CardHeader>

              <CardContent>
                <p className="whitespace-pre-wrap text-sm leading-6">
                  {ticket.description}
                </p>
              </CardContent>
            </Card>

            {/* Evidence */}
            <Card>
              <CardHeader>
                <CardTitle>
                  Evidence & Attachments
                </CardTitle>
              </CardHeader>

              <CardContent>
                {ticket.attachments.length ===
                0 ? (
                  <div className="rounded-lg border border-dashed p-8 text-center">
                    <FileImage className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />

                    <p className="text-sm font-medium">
                      No evidence uploaded
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      This ticket does not contain
                      any image attachments.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {ticket.attachments.map(
                      (attachment) => (
                        <div
                          key={attachment.id}
                          className="overflow-hidden rounded-lg border"
                        >
                          {attachment.url ? (
                            <a
                              href={
                                attachment.url
                              }
                              target="_blank"
                              rel="noreferrer"
                            >
                              <img
                                src={
                                  attachment.url
                                }
                                alt={
                                  attachment.fileName
                                }
                                className="aspect-video w-full object-cover transition-opacity hover:opacity-80"
                              />
                            </a>
                          ) : (
                            <div className="flex aspect-video items-center justify-center bg-muted">
                              <span className="text-xs text-muted-foreground">
                                Preview unavailable
                              </span>
                            </div>
                          )}

                          <div className="p-3">
                            <p className="truncate text-xs font-medium">
                              {
                                attachment.fileName
                              }
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                              {attachment.fileType}
                            </p>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Order */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Related Order
                </CardTitle>
              </CardHeader>

              <CardContent>
                {ticket.order ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Order Number
                      </p>

                      <p className="mt-1 font-medium">
                        {
                          ticket.order
                            .orderNumber
                        }
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground">
                        Order Status
                      </p>

                      <p className="mt-1 font-medium">
                        {
                          ticket.order
                            .orderStatus
                        }
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground">
                        Payment Status
                      </p>

                      <p className="mt-1 font-medium">
                        {
                          ticket.order
                            .paymentStatus
                        }
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground">
                        Courier
                      </p>

                      <p className="mt-1 font-medium">
                        {ticket.order
                          .courier ??
                          "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground">
                        Tracking Number
                      </p>

                      <p className="mt-1 font-medium">
                        {ticket.order
                          .trackingNumber ??
                          "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground">
                        Expected Delivery
                      </p>

                      <p className="mt-1 font-medium">
                        {ticket.order
                          .expectedDelivery
                          ? formatDate(
                              ticket.order
                                .expectedDelivery
                            )
                          : "—"}
                      </p>
                    </div>

                    <div className="sm:col-span-2">
                      <p className="text-xs text-muted-foreground">
                        Delivery Address
                      </p>

                      <p className="mt-1 text-sm">
                        {ticket.order
                          .deliveryAddress ??
                          "—"}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No related order is linked to
                    this ticket.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Product */}
            <Card>
              <CardHeader>
                <CardTitle>
                  Related Product
                </CardTitle>
              </CardHeader>

              <CardContent>
                {ticket.product ? (
                  <div className="flex gap-4">
                    {ticket.product.imageUrl ? (
                      <img
                        src={
                          ticket.product.imageUrl
                        }
                        alt={
                          ticket.product.name
                        }
                        className="h-24 w-24 rounded-lg border object-cover"
                      />
                    ) : (
                      <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg border bg-muted">
                        <Package className="h-6 w-6 text-muted-foreground" />
                      </div>
                    )}

                    <div>
                      <h3 className="font-semibold">
                        {ticket.product.name}
                      </h3>

                      <p className="mt-1 text-xs text-muted-foreground">
                        {ticket.product.category ??
                          "Product"}
                      </p>

                      {ticket.product.description && (
                        <p className="mt-2 text-sm text-muted-foreground">
                          {
                            ticket.product
                              .description
                          }
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No product is linked to this
                    ticket.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Customer */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Customer
                </CardTitle>
              </CardHeader>

              <CardContent>
                {ticket.customer ? (
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Name
                      </p>

                      <p className="mt-1 font-medium">
                        {ticket.customer.name}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground">
                        Email
                      </p>

                      <p className="mt-1 break-all text-sm">
                        {ticket.customer.email}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground">
                        Phone
                      </p>

                      <p className="mt-1 text-sm">
                        {ticket.customer.phone}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Customer information unavailable.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Resolution */}
            <Card>
              <CardHeader>
                <CardTitle>
                  Ticket Resolution
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-5">
                {/* Status */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Status
                  </label>

                  <select
                    value={status}
                    onChange={(event) =>
                      setStatus(
                        event.target.value
                      )
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                  >
                    <option value="OPEN">
                      Open
                    </option>

                    <option value="UNDER_REVIEW">
                      Under Review
                    </option>

                    <option value="IN_PROGRESS">
                      In Progress
                    </option>

                    <option value="RESOLVED">
                      Resolved
                    </option>

                    <option value="CLOSED">
                      Closed
                    </option>
                  </select>
                </div>

                {/* Priority */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Priority
                  </label>

                  <select
                    value={priority}
                    onChange={(event) =>
                      setPriority(
                        event.target.value
                      )
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                  >
                    <option value="URGENT">
                      Urgent
                    </option>

                    <option value="HIGH">
                      High
                    </option>

                    <option value="MEDIUM">
                      Medium
                    </option>

                    <option value="LOW">
                      Low
                    </option>
                  </select>
                </div>

                {/* Admin Notes */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Admin Notes
                  </label>

                  <Textarea
                    value={adminNotes}
                    onChange={(event) =>
                      setAdminNotes(
                        event.target.value
                      )
                    }
                    placeholder="Add internal notes about this ticket..."
                    rows={6}
                  />

                  <p className="text-xs text-muted-foreground">
                    These notes are for internal
                    support use.
                  </p>
                </div>

                {/* Save */}
                <Button
                  className="w-full"
                  onClick={saveChanges}
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Changes
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Ticket Metadata */}
            <Card>
              <CardHeader>
                <CardTitle>
                  Ticket Information
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground">
                    Created
                  </p>

                  <p className="mt-1 text-sm">
                    {formatDate(
                      ticket.createdAt
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    Last Updated
                  </p>

                  <p className="mt-1 text-sm">
                    {formatDate(
                      ticket.updatedAt
                    )}
                  </p>
                </div>

                {ticket.resolvedAt && (
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Resolved
                    </p>

                    <p className="mt-1 text-sm">
                      {formatDate(
                        ticket.resolvedAt
                      )}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function AdminTicketDetailPage() {
  return (
    <Suspense fallback={null}>
      <AdminTicketDetail />
    </Suspense>
  );
}