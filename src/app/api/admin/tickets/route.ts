import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing authentication token.",
        },
        { status: 401 }
      );
    }

    const accessToken = authHeader.substring(7);

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const serviceRoleKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (
      !supabaseUrl ||
      !publishableKey ||
      !serviceRoleKey
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Server configuration is incomplete.",
        },
        { status: 500 }
      );
    }

    /*
     * Validate the logged-in user.
     */
    const authClient = createClient(
      supabaseUrl,
      publishableKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    const {
      data: { user },
      error: userError,
    } = await authClient.auth.getUser(accessToken);

    if (userError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid authentication session.",
        },
        { status: 401 }
      );
    }

    /*
     * Server-side admin client.
     */
    const adminClient = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    /*
     * Verify admin role.
     */
    const { data: adminProfile, error: adminError } =
      await adminClient
        .from("admin_profiles")
        .select("id, email, role")
        .eq("id", user.id)
        .eq("role", "admin")
        .maybeSingle();

    if (adminError) {
      console.error("Admin profile query failed:", adminError);

      return NextResponse.json(
        {
          success: false,
          error: "Unable to verify admin privileges.",
        },
        { status: 500 }
      );
    }

    if (!adminProfile) {
      return NextResponse.json(
        {
          success: false,
          error: "Admin access denied.",
        },
        { status: 403 }
      );
    }

    /*
     * Fetch tickets.
     */
    const { data: tickets, error: ticketsError } =
      await adminClient
        .from("support_tickets")
        .select(`
          id,
          ticket_number,
          customer_id,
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
        .order("created_at", {
          ascending: false,
        });

    if (ticketsError) {
      console.error(
        "Support tickets query failed:",
        ticketsError
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to retrieve support tickets.",
        },
        { status: 500 }
      );
    }

    if (!tickets || tickets.length === 0) {
      return NextResponse.json({
        success: true,
        tickets: [],
      });
    }

    /*
     * Collect IDs for related records.
     */
    const customerIds = [
      ...new Set(
        tickets
          .map((ticket) => ticket.customer_id)
          .filter(Boolean)
      ),
    ];

    const orderIds = [
      ...new Set(
        tickets
          .map((ticket) => ticket.order_id)
          .filter(Boolean)
      ),
    ];

    const productIds = [
      ...new Set(
        tickets
          .map((ticket) => ticket.product_id)
          .filter(Boolean)
      ),
    ];

    /*
     * Fetch related customers, orders and products.
     */
    const [customersResult, ordersResult, productsResult] =
      await Promise.all([
        customerIds.length > 0
          ? adminClient
              .from("customers")
              .select("id, name, email, phone")
              .in("id", customerIds)
          : Promise.resolve({
              data: [],
              error: null,
            }),

        orderIds.length > 0
          ? adminClient
              .from("orders")
              .select("id, order_number, order_status")
              .in("id", orderIds)
          : Promise.resolve({
              data: [],
              error: null,
            }),

        productIds.length > 0
          ? adminClient
              .from("products")
              .select("id, name")
              .in("id", productIds)
          : Promise.resolve({
              data: [],
              error: null,
            }),
      ]);

    if (
      customersResult.error ||
      ordersResult.error ||
      productsResult.error
    ) {
      console.error(
        "Related ticket data query failed:",
        {
          customersError: customersResult.error,
          ordersError: ordersResult.error,
          productsError: productsResult.error,
        }
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to retrieve related ticket data.",
        },
        { status: 500 }
      );
    }

    /*
     * Create lookup maps.
     */
    const customersMap = new Map(
      (customersResult.data ?? []).map((customer) => [
        customer.id,
        customer,
      ])
    );

    const ordersMap = new Map(
      (ordersResult.data ?? []).map((order) => [
        order.id,
        order,
      ])
    );

    const productsMap = new Map(
      (productsResult.data ?? []).map((product) => [
        product.id,
        product,
      ])
    );

    /*
     * Combine everything into one response.
     */
    const formattedTickets = tickets.map((ticket) => ({
      id: ticket.id,
      ticketNumber: ticket.ticket_number,
      type: ticket.type,
      priority: ticket.priority,
      status: ticket.status,
      subject: ticket.subject,
      description: ticket.description,
      adminNotes: ticket.admin_notes,
      createdAt: ticket.created_at,
      updatedAt: ticket.updated_at,
      resolvedAt: ticket.resolved_at,

      customer: ticket.customer_id
        ? customersMap.get(ticket.customer_id) ?? null
        : null,

      order: ticket.order_id
        ? ordersMap.get(ticket.order_id) ?? null
        : null,

      product: ticket.product_id
        ? productsMap.get(ticket.product_id) ?? null
        : null,
    }));

    return NextResponse.json({
      success: true,
      tickets: formattedTickets,
    });
  } catch (error) {
    console.error(
      "Admin tickets unexpected error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error: "Unexpected server error.",
      },
      { status: 500 }
    );
  }
}