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

    const priority =
      searchParams.get("priority")?.trim() || "";

    const type =
      searchParams.get("type")?.trim() || "";

    let query = supabase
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
        resolved_at,
        customers (
          id,
          name,
          email,
          phone
        ),
        orders (
          id,
          order_number
        ),
        products (
          id,
          name,
          image_url
        )
      `)
      .order("created_at", {
        ascending: false,
      });

    if (status && status !== "ALL") {
      query = query.eq(
        "status",
        status
      );
    }

    if (
      priority &&
      priority !== "ALL"
    ) {
      query = query.eq(
        "priority",
        priority
      );
    }

    if (type && type !== "ALL") {
      query = query.eq(
        "type",
        type
      );
    }

    const { data: tickets, error } =
      await query;

    if (error) {
      console.error(
        "Admin tickets database error:",
        error
      );

      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    const filteredTickets =
      (tickets ?? []).filter((ticket) => {
        if (!search) {
          return true;
        }

        const customer =
          Array.isArray(ticket.customers)
            ? ticket.customers[0]
            : ticket.customers;

        const order =
          Array.isArray(ticket.orders)
            ? ticket.orders[0]
            : ticket.orders;

        const product =
          Array.isArray(ticket.products)
            ? ticket.products[0]
            : ticket.products;

        const searchText = [
          ticket.ticket_number,
          ticket.subject,
          ticket.description,
          customer?.name,
          customer?.email,
          customer?.phone,
          order?.order_number,
          product?.name,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchText.includes(
          search.toLowerCase()
        );
      });

    const normalizedTickets = filteredTickets.map((ticket) => {
      const customer = Array.isArray(ticket.customers)
        ? ticket.customers[0]
        : ticket.customers;

      const order = Array.isArray(ticket.orders)
        ? ticket.orders[0]
        : ticket.orders;

      const product = Array.isArray(ticket.products)
        ? ticket.products[0]
        : ticket.products;

      return {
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
        customer: customer ?? null,
        order: order ?? null,
        product: product ?? null,
      };
    });

    return NextResponse.json({
      success: true,
      tickets: normalizedTickets,
      total: normalizedTickets.length,
    });
  } catch (error) {
    console.error(
      "Admin tickets unexpected error:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load tickets",
      },
      { status: 500 }
    );
  }
}