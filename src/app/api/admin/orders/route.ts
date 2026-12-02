import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
}

if (!serviceRoleKey) {
  throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

const allowedStatuses = [
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "DELAYED",
  "CANCELLED",
];

export async function GET(request: NextRequest) {
  try {
    // -----------------------------------------
    // ADMIN AUTH
    // -----------------------------------------

    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized.",
        },
        { status: 401 }
      );
    }

    const token = authorization.replace("Bearer ", "").trim();

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid authentication.",
        },
        { status: 401 }
      );
    }

    // -----------------------------------------
    // VERIFY ADMIN PROFILE
    // -----------------------------------------

    const { data: adminProfile, error: adminError } = await supabase
      .from("admin_profiles")
      .select("id, email, role")
      .eq("id", user.id)
      .maybeSingle();

    if (adminError) {
      console.error("Admin profile query failed:", adminError);

      return NextResponse.json(
        {
          success: false,
          error: "Unable to verify admin access.",
        },
        { status: 500 }
      );
    }

    if (!adminProfile) {
      return NextResponse.json(
        {
          success: false,
          error: "Admin access required.",
        },
        { status: 403 }
      );
    }

    // -----------------------------------------
    // QUERY PARAMETERS
    // -----------------------------------------

    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "ALL";

    // -----------------------------------------
    // FETCH ORDERS
    // -----------------------------------------

    let ordersQuery = supabase
      .from("orders")
      .select(`
        id,
        order_number,
        customer_id,
        order_date,
        payment_status,
        order_status,
        tracking_number,
        courier,
        expected_delivery,
        delivery_address,
        created_at,
        updated_at
      `)
      .order("created_at", { ascending: false });

    if (
      status !== "ALL" &&
      allowedStatuses.includes(status)
    ) {
      ordersQuery = ordersQuery.eq("order_status", status);
    }

    const { data: orders, error: ordersError } = await ordersQuery;

    if (ordersError) {
      console.error("Admin orders query failed:", ordersError);

      return NextResponse.json(
        {
          success: false,
          error: "Unable to retrieve orders.",
        },
        { status: 500 }
      );
    }

    if (!orders || orders.length === 0) {
      return NextResponse.json({
        success: true,
        orders: [],
        total: 0,
      });
    }

    // -----------------------------------------
    // FETCH CUSTOMERS
    // -----------------------------------------

    const customerIds = [
      ...new Set(
        orders
          .map((order) => order.customer_id)
          .filter(Boolean)
      ),
    ];

    const { data: customers, error: customersError } =
      await supabase
        .from("customers")
        .select("id, name, email, phone")
        .in("id", customerIds);

    if (customersError) {
      console.error(
        "Admin customers query failed:",
        customersError
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to retrieve customer information.",
        },
        { status: 500 }
      );
    }

    const customerMap = new Map(
      (customers || []).map((customer) => [
        customer.id,
        customer,
      ])
    );

    // -----------------------------------------
    // FETCH ORDER ITEMS
    // -----------------------------------------

    const orderIds = orders.map((order) => order.id);

    const { data: orderItems, error: itemsError } =
      await supabase
        .from("order_items")
        .select(`
          id,
          order_id,
          product_id,
          quantity,
          price
        `)
        .in("order_id", orderIds);

    if (itemsError) {
      console.error(
        "Admin order items query failed:",
        itemsError
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to retrieve order items.",
        },
        { status: 500 }
      );
    }

    // -----------------------------------------
    // CALCULATE TOTALS
    // -----------------------------------------

    const totalsMap = new Map<string, number>();

    (orderItems || []).forEach((item) => {
      const currentTotal =
        totalsMap.get(item.order_id) || 0;

      totalsMap.set(
        item.order_id,
        currentTotal +
          Number(item.price || 0) *
            Number(item.quantity || 0)
      );
    });

    // -----------------------------------------
    // BUILD RESPONSE
    // -----------------------------------------

    let formattedOrders = orders.map((order) => {
      const customer = customerMap.get(order.customer_id);

      return {
        id: order.id,
        orderNumber: order.order_number,
        orderDate: order.order_date,
        paymentStatus: order.payment_status,
        orderStatus: order.order_status,
        trackingNumber: order.tracking_number,
        courier: order.courier,
        expectedDelivery: order.expected_delivery,
        deliveryAddress: order.delivery_address,
        createdAt: order.created_at,
        updatedAt: order.updated_at,

        customer: customer
          ? {
              id: customer.id,
              name: customer.name,
              email: customer.email,
              phone: customer.phone,
            }
          : null,

        total: totalsMap.get(order.id) || 0,
      };
    });

    // -----------------------------------------
    // SEARCH
    // -----------------------------------------

    if (search) {
      const searchLower = search.toLowerCase();

      formattedOrders = formattedOrders.filter(
        (order) =>
          order.orderNumber
            ?.toLowerCase()
            .includes(searchLower) ||
          order.customer?.name
            ?.toLowerCase()
            .includes(searchLower) ||
          order.customer?.email
            ?.toLowerCase()
            .includes(searchLower) ||
          order.customer?.phone
            ?.toLowerCase()
            .includes(searchLower)
      );
    }

    return NextResponse.json({
      success: true,
      orders: formattedOrders,
      total: formattedOrders.length,
    });
  } catch (error) {
    console.error("Admin orders API error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error.",
      },
      { status: 500 }
    );
  }
}