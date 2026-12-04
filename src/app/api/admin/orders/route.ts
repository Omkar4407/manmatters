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

    const { searchParams } =
      new URL(request.url);

    const search =
      searchParams.get("search")?.trim() || "";

    const status =
      searchParams.get("status")?.trim() || "";

    let query = supabase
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
      .order("order_date", {
        ascending: false,
      });

    if (status && status !== "ALL") {
      query = query.eq(
        "order_status",
        status
      );
    }

    const { data: orders, error } =
      await query;

    if (error) {
      console.error(
        "Admin orders database error:",
        error
      );

      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    const filteredOrders =
      (orders ?? []).filter((order) => {
        if (!search) {
          return true;
        }

        const customer =
          Array.isArray(order.customers)
            ? order.customers[0]
            : order.customers;

        const searchText = [
          order.order_number,
          order.tracking_number,
          order.courier,
          customer?.name,
          customer?.email,
          customer?.phone,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchText.includes(
          search.toLowerCase()
        );
      });

    const orderIds = filteredOrders.map((order) => order.id);

    const totals = new Map<string, number>();

    if (orderIds.length > 0) {
      const { data: items, error: itemsError } = await supabase
        .from("order_items")
        .select("order_id, quantity, price")
        .in("order_id", orderIds);

      if (itemsError) {
        console.error(
          "Admin order items database error:",
          itemsError
        );

        return NextResponse.json(
          { error: itemsError.message },
          { status: 500 }
        );
      }

      for (const item of items ?? []) {
        totals.set(
          item.order_id,
          (totals.get(item.order_id) ?? 0) +
            Number(item.price || 0) *
              Number(item.quantity || 0)
        );
      }
    }

    const ordersWithTotals = filteredOrders.map((order) => ({
      ...order,
      total: totals.get(order.id) ?? 0,
    }));

    return NextResponse.json({
      success: true,
      orders: ordersWithTotals,
      total: ordersWithTotals.length,
    });
  } catch (error) {
    console.error(
      "Admin orders API error:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unexpected error",
      },
      { status: 500 }
    );
  }
}