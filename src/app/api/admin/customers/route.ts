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

export async function GET(request: NextRequest) {
  await connection();
  try {
    const authHeader = request.headers.get("authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const token = authHeader.replace("Bearer ", "");

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return NextResponse.json(
        { error: "Invalid session" },
        { status: 401 }
      );
    }

    const { data: admin, error: adminError } =
      await supabase
        .from("admin_profiles")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();

    if (adminError || !admin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const search =
      request.nextUrl.searchParams.get("search")?.trim() || "";

    let query = supabase
      .from("customers")
      .select(`
        id,
        name,
        email,
        phone,
        created_at
      `)
      .order("created_at", { ascending: false });

    if (search) {
      query = query.or(
        `name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%`
      );
    }

    const { data: customers, error } = await query;

    if (error) {
      console.error("Customers query failed:", error);

      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    if (!customers || customers.length === 0) {
      return NextResponse.json({
        success: true,
        customers: [],
      });
    }

    const customerIds = customers.map(
      (customer) => customer.id
    );

    const { data: orders, error: ordersError } =
      await supabase
        .from("orders")
        .select(`
          id,
          customer_id,
          order_number,
          order_date,
          payment_status,
          order_status
        `)
        .in("customer_id", customerIds);

    if (ordersError) {
      console.error("Orders query failed:", ordersError);

      return NextResponse.json(
        { error: ordersError.message },
        { status: 500 }
      );
    }

    const orderIds = (orders ?? []).map(
      (order) => order.id
    );

    type OrderItem = {
      order_id: string;
      quantity: number;
      price: number;
    };
    
    let orderItems: OrderItem[] = [];
    if (orderIds.length > 0) {
      const { data, error: itemsError } =
        await supabase
          .from("order_items")
          .select(`
            order_id,
            quantity,
            price
          `)
          .in("order_id", orderIds);

      if (itemsError) {
        console.error(
          "Order items query failed:",
          itemsError
        );

        return NextResponse.json(
          { error: itemsError.message },
          { status: 500 }
        );
      }

      orderItems = data ?? [];
    }

    const result = customers.map((customer) => {
      const customerOrders = (orders ?? []).filter(
        (order) =>
          order.customer_id === customer.id
      );

      const customerOrderIds = new Set(
        customerOrders.map((order) => order.id)
      );

      const totalSpent = orderItems
        .filter((item) =>
          customerOrderIds.has(item.order_id)
        )
        .reduce(
          (sum, item) =>
            sum +
            Number(item.price || 0) *
              Number(item.quantity || 0),
          0
        );

      const latestOrder =
        customerOrders.length > 0
          ? [...customerOrders].sort(
              (a, b) =>
                new Date(b.order_date).getTime() -
                new Date(a.order_date).getTime()
            )[0]
          : null;

      return {
        ...customer,
        totalOrders: customerOrders.length,
        totalSpent,
        latestOrder,
      };
    });

    return NextResponse.json({
      success: true,
      customers: result,
    });
  } catch (error) {
    console.error("Admin customers API failed:", error);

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