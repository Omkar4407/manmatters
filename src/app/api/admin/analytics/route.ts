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
      customersResult,
      ordersResult,
      ticketsResult,
      itemsResult,
    ] = await Promise.all([
      supabase
        .from("customers")
        .select("id, created_at"),

      supabase
        .from("orders")
        .select(
          "id, customer_id, order_date, order_status, payment_status"
        ),

      supabase
        .from("support_tickets")
        .select(
          "id, type, priority, status, created_at"
        ),

      supabase
        .from("order_items")
        .select(
          "order_id, quantity, price"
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

    if (itemsResult.error) {
      throw itemsResult.error;
    }

    const customers =
      customersResult.data ?? [];

    const orders =
      ordersResult.data ?? [];

    const tickets =
      ticketsResult.data ?? [];

    const items =
      itemsResult.data ?? [];

    const revenueByOrder =
      new Map<string, number>();

    for (const item of items) {
      const current =
        revenueByOrder.get(
          item.order_id
        ) ?? 0;

      revenueByOrder.set(
        item.order_id,
        current +
          Number(item.price || 0) *
            Number(item.quantity || 0)
      );
    }

    const deliveredOrders =
      orders.filter(
        (order) =>
          order.order_status ===
          "DELIVERED"
      );

    const revenue =
      deliveredOrders.reduce(
        (sum, order) =>
          sum +
          (revenueByOrder.get(
            order.id
          ) ?? 0),
        0
      );

    const statusDistribution =
      orders.reduce(
        (acc: Record<string, number>, order) => {
          acc[order.order_status] =
            (acc[order.order_status] ??
              0) + 1;

          return acc;
        },
        {}
      );

    const ticketStatusDistribution =
      tickets.reduce(
        (acc: Record<string, number>, ticket) => {
          acc[ticket.status] =
            (acc[ticket.status] ??
              0) + 1;

          return acc;
        },
        {}
      );

    const ticketPriorityDistribution =
      tickets.reduce(
        (acc: Record<string, number>, ticket) => {
          acc[ticket.priority] =
            (acc[ticket.priority] ??
              0) + 1;

          return acc;
        },
        {}
      );

    const ticketTypeDistribution =
      tickets.reduce(
        (acc: Record<string, number>, ticket) => {
          acc[ticket.type] =
            (acc[ticket.type] ??
              0) + 1;

          return acc;
        },
        {}
      );

    const monthlyOrders: Record<
      string,
      number
    > = {};

    const monthlyRevenue: Record<
      string,
      number
    > = {};

    for (const order of orders) {
      const date = new Date(
        order.order_date
      );

      const key = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;

      monthlyOrders[key] =
        (monthlyOrders[key] ?? 0) + 1;

      if (
        order.order_status ===
        "DELIVERED"
      ) {
        monthlyRevenue[key] =
          (monthlyRevenue[key] ?? 0) +
          (revenueByOrder.get(
            order.id
          ) ?? 0);
      }
    }

    return NextResponse.json({
      success: true,

      summary: {
        customers: customers.length,
        orders: orders.length,
        tickets: tickets.length,
        revenue,
        deliveredOrders:
          deliveredOrders.length,
        activeTickets:
          tickets.filter(
            (ticket) =>
              ticket.status !==
                "RESOLVED" &&
              ticket.status !==
                "CLOSED"
          ).length,
      },

      statusDistribution,
      ticketStatusDistribution,
      ticketPriorityDistribution,
      ticketTypeDistribution,

      monthlyOrders:
        Object.entries(
          monthlyOrders
        )
          .sort(([a], [b]) =>
            a.localeCompare(b)
          )
          .map(([month, count]) => ({
            month,
            count,
          })),

      monthlyRevenue:
        Object.entries(
          monthlyRevenue
        )
          .sort(([a], [b]) =>
            a.localeCompare(b)
          )
          .map(([month, revenue]) => ({
            month,
            revenue,
          })),
    });
  } catch (error) {
    console.error(
      "Analytics API failed:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load analytics",
      },
      { status: 500 }
    );
  }
}