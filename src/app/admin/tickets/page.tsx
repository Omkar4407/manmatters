"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ClipboardList,
  Search,
} from "lucide-react";

import { supabase } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
};

type Order = {
  id: string;
  order_number: string;
  order_status: string;
};

type Product = {
  id: string;
  name: string;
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
  customer: Customer | null;
  order: Order | null;
  product: Product | null;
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

function getPriorityVariant(
  priority: string
) {
  if (priority === "URGENT") {
    return "destructive" as const;
  }

  if (priority === "HIGH") {
    return "destructive" as const;
  }

  return "secondary" as const;
}

function getStatusVariant(
  status: string
) {
  if (status === "RESOLVED" || status === "CLOSED") {
    return "secondary" as const;
  }

  return "outline" as const;
}

export default function AdminTicketsPage() {
  const router = useRouter();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [issueFilter, setIssueFilter] = useState("ALL");

  useEffect(() => {
    async function loadTickets() {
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
        "/api/admin/tickets",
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
            "Unable to load support tickets."
        );
        setLoading(false);
        return;
      }

      setTickets(result.tickets ?? []);
      setLoading(false);
    }

    loadTickets();
  }, [router]);

  const filteredTickets = useMemo(() => {
    const normalizedSearch =
      search.trim().toLowerCase();

    return tickets.filter((ticket) => {
      const matchesSearch =
        !normalizedSearch ||
        ticket.ticketNumber
          .toLowerCase()
          .includes(normalizedSearch) ||
        ticket.subject
          .toLowerCase()
          .includes(normalizedSearch) ||
        ticket.customer?.name
          ?.toLowerCase()
          .includes(normalizedSearch) ||
        ticket.customer?.email
          ?.toLowerCase()
          .includes(normalizedSearch) ||
        ticket.order?.order_number
          ?.toLowerCase()
          .includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "ALL" ||
        ticket.status === statusFilter;

      const matchesPriority =
        priorityFilter === "ALL" ||
        ticket.priority === priorityFilter;

      const matchesIssue =
        issueFilter === "ALL" ||
        ticket.type === issueFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPriority &&
        matchesIssue
      );
    });
  }, [
    tickets,
    search,
    statusFilter,
    priorityFilter,
    issueFilter,
  ]);

  if (loading) {
    return (
      <main className="min-h-screen bg-muted/30 flex items-center justify-center">
        <p className="text-sm text-muted-foreground">
          Loading support tickets...
        </p>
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
          href="/admin"
          className="mb-6 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Link>

        {/* Page Header */}
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">
              Support Tickets
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Review and manage customer support requests.
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <ClipboardList className="h-4 w-4" />
            {filteredTickets.length} tickets
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="grid gap-4 lg:grid-cols-4">
              {/* Search */}
              <div className="relative lg:col-span-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  placeholder="Search tickets..."
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  className="pl-9"
                />
              </div>

              {/* Status */}
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value)
                }
                className="h-10 rounded-md border bg-background px-3 text-sm"
              >
                <option value="ALL">
                  All Statuses
                </option>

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

              {/* Priority */}
              <select
                value={priorityFilter}
                onChange={(event) =>
                  setPriorityFilter(event.target.value)
                }
                className="h-10 rounded-md border bg-background px-3 text-sm"
              >
                <option value="ALL">
                  All Priorities
                </option>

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

              {/* Issue */}
              <select
                value={issueFilter}
                onChange={(event) =>
                  setIssueFilter(event.target.value)
                }
                className="h-10 rounded-md border bg-background px-3 text-sm"
              >
                <option value="ALL">
                  All Issues
                </option>

                <option value="DAMAGED_PRODUCT">
                  Damaged Product
                </option>

                <option value="WRONG_PRODUCT">
                  Wrong Product
                </option>

                <option value="MISSING_PRODUCT">
                  Missing Product
                </option>

                <option value="ORDER_NOT_RECEIVED">
                  Order Not Received
                </option>

                <option value="DELIVERY_ISSUE">
                  Delivery Issue
                </option>

                <option value="REFUND">
                  Refund
                </option>

                <option value="RETURN">
                  Return
                </option>

                <option value="OTHER">
                  Other
                </option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Ticket List */}
        {filteredTickets.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <ClipboardList className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />

              <h3 className="font-semibold">
                No tickets found
              </h3>

              <p className="mt-1 text-sm text-muted-foreground">
                Try changing your search or filters.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredTickets.map((ticket) => (
              <Card
                key={ticket.id}
                className="transition-shadow hover:shadow-sm"
              >
                <CardContent className="p-5">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    {/* Main */}
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold">
                          {ticket.ticketNumber}
                        </span>

                        <Badge
                          variant={getStatusVariant(
                            ticket.status
                          )}
                        >
                          {statusLabels[
                            ticket.status
                          ] ?? ticket.status}
                        </Badge>

                        <Badge
                          variant={getPriorityVariant(
                            ticket.priority
                          )}
                        >
                          {priorityLabels[
                            ticket.priority
                          ] ?? ticket.priority}
                        </Badge>
                      </div>

                      <h3 className="text-base font-semibold">
                        {ticket.subject}
                      </h3>

                      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                        <span>
                          Customer:{" "}
                          <span className="text-foreground">
                            {ticket.customer?.name ??
                              "Unknown"}
                          </span>
                        </span>

                        <span>
                          Order:{" "}
                          <span className="text-foreground">
                            {ticket.order
                              ?.order_number ??
                              "Not linked"}
                          </span>
                        </span>

                        <span>
                          Issue:{" "}
                          <span className="text-foreground">
                            {issueLabels[
                              ticket.type
                            ] ?? ticket.type}
                          </span>
                        </span>
                      </div>

                      <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
                        {ticket.description}
                      </p>
                    </div>

                    {/* Right */}
                    <div className="flex shrink-0 flex-col items-start gap-3 lg:items-end">
                      <span className="text-xs text-muted-foreground">
                        {formatDate(
                          ticket.createdAt
                        )}
                      </span>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          router.push(
                            `/admin/tickets/${ticket.id}`
                          )
                        }
                      >
                        View Ticket
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}