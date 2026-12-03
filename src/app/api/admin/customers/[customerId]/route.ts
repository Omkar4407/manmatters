import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error(
    "Missing Supabase environment variables"
  );
}

const supabase = createClient(
  supabaseUrl,
  serviceRoleKey
);

async function verifyAdmin(
  request: NextRequest
) {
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

  const { data: admin } =
    await supabase
      .from("admin_profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

  return admin ? user : null;
}

export async function GET(
  request: NextRequest,
  context: {
    params: Promise<{
      customerId: string;
    }>;
  }
) {
  try {
    const admin =
      await verifyAdmin(request);

    if (!admin) {
      return NextResponse.json(
        {
          error:
            "Admin access required",
        },
        { status: 403 }
      );
    }

    const { customerId } =
      await context.params;

    const {
      data: customer,
      error: customerError,
    } = await supabase
      .from("customers")
      .select("*")
      .eq("id", customerId)
      .single();

    if (
      customerError ||
      !customer
    ) {
      return NextResponse.json(
        {
          error:
            "Customer not found",
        },
        { status: 404 }
      );
    }

    const {
      data: orders,
      error: ordersError,
    } = await supabase
      .from("orders")
      .select(`
        id,
        order_number,
        order_date,
        payment_status,
        order_status,
        tracking_number,
        courier,
        expected_delivery,
        delivery_address
      `)
      .eq("customer_id", customerId)
      .order("order_date", {
        ascending: false,
      });

    if (ordersError) {
      return NextResponse.json(
        {
          error:
            ordersError.message,
        },
        { status: 500 }
      );
    }

    const orderIds =
      (orders ?? []).map(
        (order) => order.id
      );

    type OrderItem = {
      id: string;
      order_id: string;
      product_id: string;
      quantity: number;
      price: number;
      products: {
        id: string;
        name: string;
        image_url: string | null;
      } | null;
    };

    let orderItems: OrderItem[] =
      [];

    if (orderIds.length > 0) {
      const {
        data,
        error,
      } = await supabase
        .from("order_items")
        .select(`
          id,
          order_id,
          product_id,
          quantity,
          price,
          products (
            id,
            name,
            image_url
          )
        `)
        .in(
          "order_id",
          orderIds
        );

      if (error) {
        return NextResponse.json(
          {
            error:
              error.message,
          },
          { status: 500 }
        );
      }

      orderItems =
        (data ?? []).map(
          (item) => ({
            id: item.id,
            order_id:
              item.order_id,
            product_id:
              item.product_id,
            quantity:
              item.quantity,
            price: item.price,
            products:
              Array.isArray(
                item.products
              )
                ? item.products[0] ??
                  null
                : item.products ??
                  null,
          })
        );
    }

    const {
      data: tickets,
      error: ticketsError,
    } = await supabase
      .from("support_tickets")
      .select(`
        id,
        ticket_number,
        order_id,
        product_id,
        type,
        priority,
        status,
        subject,
        description,
        admin_notes,
        created_at,
        updated_at,
        resolved_at
      `)
      .eq(
        "customer_id",
        customerId
      )
      .order("created_at", {
        ascending: false,
      });

    if (ticketsError) {
      return NextResponse.json(
        {
          error:
            ticketsError.message,
        },
        { status: 500 }
      );
    }

    const enrichedOrders =
      (orders ?? []).map(
        (order) => {
          const items =
            orderItems.filter(
              (item) =>
                item.order_id ===
                order.id
            );

          const total =
            items.reduce(
              (
                sum,
                item
              ) =>
                sum +
                Number(
                  item.price ||
                    0
                ) *
                  Number(
                    item.quantity ||
                      0
                  ),
              0
            );

          return {
            ...order,
            items,
            total,
          };
        }
      );

    const totalSpent =
      enrichedOrders.reduce(
        (sum, order) =>
          sum + order.total,
        0
      );

    return NextResponse.json({
      success: true,
      customer,
      orders:
        enrichedOrders,
      tickets:
        tickets ?? [],
      summary: {
        totalOrders:
          enrichedOrders.length,

        totalSpent,

        totalTickets:
          tickets?.length ?? 0,

        activeTickets:
          tickets?.filter(
            (ticket) =>
              ticket.status !==
                "RESOLVED" &&
              ticket.status !==
                "CLOSED"
          ).length ?? 0,
      },
    });
  } catch (error) {
    console.error(
      "Customer detail API failed:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unknown error",
      },
      { status: 500 }
    );
  }
}