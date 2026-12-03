import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error(
    "Missing Supabase environment variables"
  );
}

const supabase = createClient(
  supabaseUrl,
  serviceRoleKey
);

async function verifyAdmin(request: NextRequest) {
  const authorization =
    request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  const token = authorization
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

export async function GET(
  request: NextRequest,
  context: {
    params: Promise<{
      orderId: string;
    }>;
  }
) {
  try {
    const admin = await verifyAdmin(request);

    if (!admin) {
      return NextResponse.json(
        {
          error: "Admin access required",
        },
        { status: 403 }
      );
    }

    const { orderId } = await context.params;

    if (!orderId) {
      return NextResponse.json(
        {
          error: "Order ID is required",
        },
        { status: 400 }
      );
    }

    const {
      data: order,
      error: orderError,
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
        delivery_address,
        customer_id,
        customers (
          id,
          name,
          email,
          phone
        )
      `)
      .eq("id", orderId)
      .single();

    if (orderError || !order) {
      return NextResponse.json(
        {
          error: "Order not found",
        },
        { status: 404 }
      );
    }

    const {
      data: orderItems,
      error: orderItemsError,
    } = await supabase
      .from("order_items")
      .select(`
        id,
        quantity,
        price,
        product_id,
        products (
          id,
          name,
          image_url
        )
      `)
      .eq("order_id", orderId);

    if (orderItemsError) {
      return NextResponse.json(
        {
          error: orderItemsError.message,
        },
        { status: 500 }
      );
    }

    const {
      data: statusHistory,
      error: historyError,
    } = await supabase
      .from("order_status_history")
      .select(`
        id,
        status,
        note,
        created_at
      `)
      .eq("order_id", orderId)
      .order("created_at", {
        ascending: true,
      });

    if (historyError) {
      return NextResponse.json(
        {
          error: historyError.message,
        },
        { status: 500 }
      );
    }

    const normalizedItems =
      (orderItems ?? []).map((item) => ({
        id: item.id,
        quantity: Number(item.quantity),
        price: Number(item.price),
        products: Array.isArray(item.products)
          ? item.products[0] ?? null
          : item.products ?? null,
      }));

    const customer = Array.isArray(
      order.customers
    )
      ? order.customers[0] ?? null
      : order.customers;

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        order_number: order.order_number,
        order_date: order.order_date,
        payment_status: order.payment_status,
        order_status: order.order_status,
        tracking_number: order.tracking_number,
        courier: order.courier,
        expected_delivery:
          order.expected_delivery,
        delivery_address:
          order.delivery_address,
        customers: customer,
        order_items: normalizedItems,
        statusHistory: statusHistory ?? [],
      },
    });
  } catch (error) {
    console.error(
      "Admin order detail API error:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load order",
      },
      { status: 500 }
    );
  }
}