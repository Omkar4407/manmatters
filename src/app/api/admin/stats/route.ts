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
          error: "Missing Supabase environment variables.",
        },
        { status: 500 }
      );
    }

    // Validate logged-in user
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

    // Server-side admin client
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

    // Verify admin
    const { data: adminProfile, error: adminError } =
      await adminClient
        .from("admin_profiles")
        .select("id, email, role")
        .eq("id", user.id)
        .eq("role", "admin")
        .maybeSingle();

    if (adminError) {
      console.error("ADMIN PROFILE ERROR:", adminError);

      return NextResponse.json(
        {
          success: false,
          error: "Admin profile query failed.",
          details: adminError.message,
        },
        { status: 500 }
      );
    }

    if (!adminProfile) {
      return NextResponse.json(
        {
          success: false,
          error: "Admin profile not found.",
        },
        { status: 403 }
      );
    }

    // Test customers
    const customersResult = await adminClient
      .from("customers")
      .select("*", {
        count: "exact",
        head: true,
      });

    if (customersResult.error) {
      console.error(
        "CUSTOMERS QUERY ERROR:",
        customersResult.error
      );

      return NextResponse.json(
        {
          success: false,
          error: "Customers query failed.",
          details: customersResult.error.message,
          code: customersResult.error.code,
        },
        { status: 500 }
      );
    }

    // Test orders
    const ordersResult = await adminClient
      .from("orders")
      .select("*", {
        count: "exact",
        head: true,
      });

    if (ordersResult.error) {
      console.error(
        "ORDERS QUERY ERROR:",
        ordersResult.error
      );

      return NextResponse.json(
        {
          success: false,
          error: "Orders query failed.",
          details: ordersResult.error.message,
          code: ordersResult.error.code,
        },
        { status: 500 }
      );
    }

    // Test support tickets
    const ticketsResult = await adminClient
      .from("support_tickets")
      .select("*", {
        count: "exact",
        head: true,
      });

    if (ticketsResult.error) {
      console.error(
        "TICKETS QUERY ERROR:",
        ticketsResult.error
      );

      return NextResponse.json(
        {
          success: false,
          error: "Support tickets query failed.",
          details: ticketsResult.error.message,
          code: ticketsResult.error.code,
        },
        { status: 500 }
      );
    }

    // Active tickets
    const activeTicketsResult = await adminClient
      .from("support_tickets")
      .select("*", {
        count: "exact",
        head: true,
      })
      .in("status", [
        "OPEN",
        "UNDER_REVIEW",
        "IN_PROGRESS",
      ]);

    if (activeTicketsResult.error) {
      console.error(
        "ACTIVE TICKETS QUERY ERROR:",
        activeTicketsResult.error
      );

      return NextResponse.json(
        {
          success: false,
          error: "Active tickets query failed.",
          details: activeTicketsResult.error.message,
          code: activeTicketsResult.error.code,
        },
        { status: 500 }
      );
    }

    // Urgent tickets
    const urgentTicketsResult = await adminClient
      .from("support_tickets")
      .select("*", {
        count: "exact",
        head: true,
      })
      .eq("priority", "URGENT")
      .in("status", [
        "OPEN",
        "UNDER_REVIEW",
        "IN_PROGRESS",
      ]);

    if (urgentTicketsResult.error) {
      console.error(
        "URGENT TICKETS QUERY ERROR:",
        urgentTicketsResult.error
      );

      return NextResponse.json(
        {
          success: false,
          error: "Urgent tickets query failed.",
          details: urgentTicketsResult.error.message,
          code: urgentTicketsResult.error.code,
        },
        { status: 500 }
      );
    }

    // Resolved tickets
    const resolvedTicketsResult = await adminClient
      .from("support_tickets")
      .select("*", {
        count: "exact",
        head: true,
      })
      .in("status", [
        "RESOLVED",
        "CLOSED",
      ]);

    if (resolvedTicketsResult.error) {
      console.error(
        "RESOLVED TICKETS QUERY ERROR:",
        resolvedTicketsResult.error
      );

      return NextResponse.json(
        {
          success: false,
          error: "Resolved tickets query failed.",
          details: resolvedTicketsResult.error.message,
          code: resolvedTicketsResult.error.code,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      stats: {
        totalCustomers: customersResult.count ?? 0,
        totalOrders: ordersResult.count ?? 0,
        totalTickets: ticketsResult.count ?? 0,
        activeTickets: activeTicketsResult.count ?? 0,
        urgentTickets: urgentTicketsResult.count ?? 0,
        resolvedTickets: resolvedTicketsResult.count ?? 0,
      },
    });
  } catch (error) {
    console.error("ADMIN STATS UNEXPECTED ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unexpected server error.",
        details:
          error instanceof Error
            ? error.message
            : String(error),
      },
      { status: 500 }
    );
  }
}