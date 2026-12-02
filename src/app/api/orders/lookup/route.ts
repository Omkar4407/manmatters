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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const orderNumber =
      typeof body.orderNumber === "string"
        ? body.orderNumber.trim().toUpperCase()
        : "";

    const phone =
      typeof body.phone === "string"
        ? body.phone.trim()
        : "";

    // --------------------------------------------------
    // 1. Require at least one identifier
    // --------------------------------------------------

    if (!orderNumber && !phone) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Please enter an order number or phone number.",
        },
        { status: 400 }
      );
    }

    // --------------------------------------------------
    // 2. Find the order
    // --------------------------------------------------

    let order;

    // -----------------------------------------------
    // ORDER NUMBER SEARCH
    // -----------------------------------------------

    if (orderNumber) {
      const { data, error } = await supabase
        .from("orders")
        .select(
          `
          id,
          order_number,
          order_date,
          payment_status,
          order_status,
          tracking_number,
          courier,
          expected_delivery,
          delivery_address,
          created_at,
          updated_at,
          customer_id
        `
        )
        .eq("order_number", orderNumber)
        .maybeSingle();

      if (error) {
        console.error(
          "Order number lookup error:",
          error
        );

        return NextResponse.json(
          {
            success: false,
            error: "Unable to retrieve order.",
          },
          { status: 500 }
        );
      }

      if (!data) {
        return NextResponse.json(
          {
            success: false,
            error: "Order not found.",
          },
          { status: 404 }
        );
      }

      order = data;
    }

    // -----------------------------------------------
    // PHONE NUMBER SEARCH
    // -----------------------------------------------

    else {
      const { data: customer, error: customerError } =
        await supabase
          .from("customers")
          .select(
            `
            id,
            name,
            email,
            phone
          `
          )
          .eq("phone", phone)
          .maybeSingle();

      if (customerError) {
        console.error(
          "Customer lookup error:",
          customerError
        );

        return NextResponse.json(
          {
            success: false,
            error: "Unable to verify phone number.",
          },
          { status: 500 }
        );
      }

      if (!customer) {
        return NextResponse.json(
          {
            success: false,
            error:
              "No customer found with this phone number.",
          },
          { status: 404 }
        );
      }

      // Get the customer's latest order
      const { data: latestOrder, error: orderError } =
        await supabase
          .from("orders")
          .select(
            `
            id,
            order_number,
            order_date,
            payment_status,
            order_status,
            tracking_number,
            courier,
            expected_delivery,
            delivery_address,
            created_at,
            updated_at,
            customer_id
          `
          )
          .eq("customer_id", customer.id)
          .order("order_date", {
            ascending: false,
          })
          .limit(1)
          .maybeSingle();

      if (orderError) {
        console.error(
          "Latest order lookup error:",
          orderError
        );

        return NextResponse.json(
          {
            success: false,
            error:
              "Unable to retrieve customer order.",
          },
          { status: 500 }
        );
      }

      if (!latestOrder) {
        return NextResponse.json(
          {
            success: false,
            error:
              "No orders were found for this phone number.",
          },
          { status: 404 }
        );
      }

      order = latestOrder;
    }

    // --------------------------------------------------
    // 3. Get customer
    // --------------------------------------------------

    const { data: customer, error: customerError } =
      await supabase
        .from("customers")
        .select(
          `
          id,
          name,
          email,
          phone
        `
        )
        .eq("id", order.customer_id)
        .single();

    if (customerError || !customer) {
      console.error(
        "Customer retrieval error:",
        customerError
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Unable to retrieve customer information.",
        },
        { status: 500 }
      );
    }

    // --------------------------------------------------
    // 4. Get order items + products
    // --------------------------------------------------

    const { data: orderItems, error: itemsError } =
      await supabase
        .from("order_items")
        .select(
          `
          id,
          quantity,
          price,
          product_id,
          products (
            id,
            name,
            slug,
            category,
            description,
            price,
            image_url,
            how_to_use,
            usage_frequency,
            ingredients,
            benefits,
            allergen_information,
            warnings,
            precautions
          )
        `
        )
        .eq("order_id", order.id);

    if (itemsError) {
      console.error(
        "Order items lookup error:",
        itemsError
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Unable to retrieve order items.",
        },
        { status: 500 }
      );
    }

    // --------------------------------------------------
    // 5. Get status history
    // --------------------------------------------------

    const {
      data: statusHistory,
      error: historyError,
    } = await supabase
      .from("order_status_history")
      .select(
        `
        id,
        status,
        note,
        created_at
        `
      )
      .eq("order_id", order.id)
      .order("created_at", {
        ascending: true,
      });

    if (historyError) {
      console.error(
        "Order status history lookup error:",
        historyError
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Unable to retrieve order status history.",
        },
        { status: 500 }
      );
    }

    // --------------------------------------------------
    // 6. Return complete order
    // --------------------------------------------------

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

        customer: {
          id: customer.id,
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
        },

        items:
          orderItems?.map((item) => ({
            id: item.id,
            quantity: item.quantity,
            price: item.price,
            productId: item.product_id,
            product: item.products,
          })) ?? [],

        statusHistory: statusHistory ?? [],
      },
    });
  } catch (error) {
    console.error(
      "Unexpected order lookup error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          "Something went wrong while looking up the order.",
      },
      { status: 500 }
    );
  }
}