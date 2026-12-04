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
    return false;
  }

  const token = authHeader.replace(
    "Bearer ",
    ""
  );

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    return false;
  }

  const { data: admin } = await supabase
    .from("admin_profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  return !!admin;
}

export async function GET(
  request: NextRequest
) {
  await connection();
  try {
    const isAdmin =
      await verifyAdmin(request);

    if (!isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const [
      customers,
      orders,
      tickets,
      recentOrders,
      recentTickets,
    ] = await Promise.all([
      supabase
        .from("customers")
        .select("id", {
          count: "exact",
          head: true,
        }),

      supabase
        .from("orders")
        .select(
          "id, order_number, order_status, order_date, customer_id",
          { count: "exact" }
        ),

      supabase
        .from("support_tickets")
        .select(
          "id, ticket_number, status, priority, subject, created_at, customer_id",
          { count: "exact" }
        ),

      supabase
        .from("orders")
        .select(`
          id,
          order_number,
          order_status,
          order_date,
          customers (
            name
          )
        `)
        .order("order_date", {
          ascending: false,
        })
        .limit(5),

      supabase
        .from("support_tickets")
        .select(`
          id,
          ticket_number,
          subject,
          status,
          priority,
          created_at,
          customers (
            name
          )
        `)
        .order("created_at", {
          ascending: false,
        })
        .limit(5),
    ]);

    if (customers.error) {
      throw customers.error;
    }

    if (orders.error) {
      throw orders.error;
    }

    if (tickets.error) {
      throw tickets.error;
    }

    if (recentOrders.error) {
      throw recentOrders.error;
    }

    if (recentTickets.error) {
      throw recentTickets.error;
    }

    const orderRows =
      orders.data ?? [];

    const ticketRows =
      tickets.data ?? [];

    return NextResponse.json({
      success: true,

      stats: {
        customers:
          customers.count ?? 0,

        orders:
          orders.count ?? 0,

        tickets:
          tickets.count ?? 0,

        activeTickets:
          ticketRows.filter(
            (ticket) =>
              ticket.status !==
                "RESOLVED" &&
              ticket.status !==
                "CLOSED"
          ).length,

        urgentTickets:
          ticketRows.filter(
            (ticket) =>
              ticket.priority ===
                "URGENT" &&
              ticket.status !==
                "RESOLVED" &&
              ticket.status !==
                "CLOSED"
          ).length,

        deliveredOrders:
          orderRows.filter(
            (order) =>
              order.order_status ===
              "DELIVERED"
          ).length,
      },

      orderStatus: orderRows.reduce(
        (
          acc: Record<
            string,
            number
          >,
          order
        ) => {
          acc[
            order.order_status
          ] =
            (acc[
              order.order_status
            ] ?? 0) + 1;

          return acc;
        },
        {}
      ),

      recentOrders:
        recentOrders.data ?? [],

      recentTickets:
        recentTickets.data ?? [],
    });
  } catch (error) {
    console.error(
      "Dashboard API failed:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load dashboard",
      },
      { status: 500 }
    );
  }
}