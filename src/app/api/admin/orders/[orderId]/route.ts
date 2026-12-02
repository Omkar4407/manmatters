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

const supabase = createClient(
  supabaseUrl,
  serviceRoleKey
);

export async function GET(
  request: NextRequest,
  context: {
    params: Promise<{ orderId: string }>;
  }
) {
  try {
    // -----------------------------------------
    // ADMIN AUTH
    // -----------------------------------------

    const authorization =
      request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized.",
        },
        { status: 401 }
      );
    }

    const token = authorization
      .replace("Bearer ", "")
      .trim();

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
    // VERIFY ADMIN
    // -----------------------------------------

    const { data: adminProfile, error: adminError } =
      await supabase
        .from("admin_profiles")
        .select("id, email, role")
        .eq("id", user.id)
        .maybeSingle();

    if (adminError) {
      console.error(
        "Admin profile query failed:",
        adminError
      );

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
    // GET ORDER ID
    // -----------------------------------------

    const { orderId } = await context.params;

    if (!orderId) {
      return NextResponse.json(
        {
          success: false,
          error: "Order ID is required.",
        },
        { status: 400 }
      );
    }

    // -----------------------------------------
    // FETCH ORDER
    // -----------------------------------------

    const { data: order, error: orderError } =
      await supabase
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
        .eq("id", orderId)
        .maybeSingle();

    if (orderError) {
      console.error(
        "Admin order query failed:",
        orderError
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to retrieve order.",
        },
        { status: 500 }
      );
    }

    if (!order) {
      return NextResponse.json(
        {
          success: false,
          error: "Order not found.",
        },
        { status: 404 }
      );
    }

    // -----------------------------------------
    // FETCH CUSTOMER
    // -----------------------------------------

    const { data: customer, error: customerError } =
      await supabase
        .from("customers")
        .select(`
          id,
          name,
          email,
          phone,
          created_at
        `)
        .eq("id", order.customer_id)
        .maybeSingle();

    if (customerError) {
      console.error(
        "Customer query failed:",
        customerError
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to retrieve customer.",
        },
        { status: 500 }
      );
    }

    // -----------------------------------------
    // FETCH ORDER ITEMS
    // -----------------------------------------

    const { data: orderItems, error: itemsError } =
      await supabase
        .from("order_items")
        .select(`
          id,
          product_id,
          quantity,
          price
        `)
        .eq("order_id", order.id);

    if (itemsError) {
      console.error(
        "Order items query failed:",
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
    // FETCH PRODUCTS
    // -----------------------------------------

    const productIds = [
      ...new Set(
        (orderItems || [])
          .map((item) => item.product_id)
          .filter(Boolean)
      ),
    ];

    let products: {
      id: string;
      name: string;
      slug: string;
      category: string;
      image_url: string | null;
      price: number;
    }[] = [];

    if (productIds.length > 0) {
      const { data: productData, error: productsError } =
        await supabase
          .from("products")
          .select(`
            id,
            name,
            slug,
            category,
            image_url,
            price
          `)
          .in("id", productIds);

      if (productsError) {
        console.error(
          "Products query failed:",
          productsError
        );

        return NextResponse.json(
          {
            success: false,
            error: "Unable to retrieve products.",
          },
          { status: 500 }
        );
      }

      products = productData || [];
    }

    const productMap = new Map(
      products.map((product) => [
        product.id,
        product,
      ])
    );

    // -----------------------------------------
    // BUILD ORDER ITEMS
    // -----------------------------------------

    const formattedItems = (orderItems || []).map(
      (item) => {
        const product = productMap.get(
          item.product_id
        );

        return {
          id: item.id,
          productId: item.product_id,
          quantity: item.quantity,
          price: Number(item.price || 0),

          product: product
            ? {
                id: product.id,
                name: product.name,
                slug: product.slug,
                category: product.category,
                imageUrl: product.image_url,
                currentPrice: Number(
                  product.price || 0
                ),
              }
            : null,
        };
      }
    );

    // -----------------------------------------
    // CALCULATE TOTAL
    // -----------------------------------------

    const total = formattedItems.reduce(
      (sum, item) =>
        sum +
        item.price * Number(item.quantity || 0),
      0
    );

    // -----------------------------------------
    // FETCH STATUS HISTORY
    // -----------------------------------------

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
      .eq("order_id", order.id)
      .order("created_at", {
        ascending: true,
      });

    if (historyError) {
      console.error(
        "Order status history query failed:",
        historyError
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to retrieve order history.",
        },
        { status: 500 }
      );
    }

    // -----------------------------------------
    // RESPONSE
    // -----------------------------------------

    return NextResponse.json({
      success: true,

      order: {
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
              createdAt: customer.created_at,
            }
          : null,

        items: formattedItems,

        total,

        statusHistory:
          statusHistory || [],
      },
    });
  } catch (error) {
    console.error(
      "Admin order detail API error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error.",
      },
      { status: 500 }
    );
  }
}