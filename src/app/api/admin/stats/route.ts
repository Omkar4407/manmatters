import { connection, NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("Missing Supabase environment variables");
}

const supabase = createClient(
  supabaseUrl,
  serviceRoleKey
);

async function verifyAdmin(request: NextRequest) {
  const authHeader =
    request.headers.get("authorization");

  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader
    .replace("Bearer ", "")
    .trim();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    return null;
  }

  const { data: admin, error: adminError } =
    await supabase
      .from("admin_profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

  if (adminError || !admin) {
    return null;
  }

  return user;
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const admin = await verifyAdmin(request);

    if (!admin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const [
      customersResult,
      ordersResult,
      ticketsResult,
    ] = await Promise.all([
      supabase
        .from("customers")
        .select("id", {
          count: "exact",
          head: true,
        }),

      supabase
        .from("orders")
        .select("id", {
          count: "exact",
          head: true,
        }),

      supabase
        .from("support_tickets")
        .select(
          "id, status, priority",
          {
            count: "exact",
          }
        ),
    ]);

    if (customersResult.error) {
      throw customersResult.error;
    }

    if (ordersResult.error) {
      throw ordersResult.error;
    }

    if (ticketsResult.error) {
      throw ticketsResult.error;
    }

    const tickets =
      ticketsResult.data ?? [];

    const activeTickets =
      tickets.filter(
        (ticket) =>
          ticket.status !== "RESOLVED" &&
          ticket.status !== "CLOSED"
      ).length;

    const urgentTickets =
      tickets.filter(
        (ticket) =>
          ticket.priority === "URGENT" &&
          ticket.status !== "RESOLVED" &&
          ticket.status !== "CLOSED"
      ).length;

    const resolvedTickets =
      tickets.filter(
        (ticket) =>
          ticket.status === "RESOLVED" ||
          ticket.status === "CLOSED"
      ).length;

    return NextResponse.json({
      success: true,
      stats: {
        totalCustomers:
          customersResult.count ?? 0,

        totalOrders:
          ordersResult.count ?? 0,

        totalTickets:
          ticketsResult.count ?? 0,

        activeTickets,

        urgentTickets,

        resolvedTickets,
      },
    });
  } catch (error) {
    console.error(
      "ADMIN STATS UNEXPECTED ERROR:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load admin statistics",
      },
      { status: 500 }
    );
  }
}