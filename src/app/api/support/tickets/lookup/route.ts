import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const ticketNumber = String(body.ticketNumber ?? "")
      .trim()
      .toUpperCase();

    const phone = String(body.phone ?? "").trim();

    if (!ticketNumber || !phone) {
      return NextResponse.json(
        {
          success: false,
          error: "Ticket number and phone number are required.",
        },
        { status: 400 }
      );
    }

    // Find customer
    const { data: customer, error: customerError } = await supabase
      .from("customers")
      .select("id, name, email, phone")
      .eq("phone", phone)
      .maybeSingle();

    if (customerError) {
      console.error("Customer lookup error:", customerError);

      return NextResponse.json(
        {
          success: false,
          error: "Unable to verify customer.",
        },
        { status: 500 }
      );
    }

    if (!customer) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid ticket number or phone number.",
        },
        { status: 401 }
      );
    }

    // Find ticket belonging to this customer
    const { data: ticket, error: ticketError } = await supabase
      .from("support_tickets")
      .select(`
        id,
        ticket_number,
        type,
        priority,
        status,
        subject,
        description,
        admin_notes,
        created_at,
        updated_at,
        resolved_at,
        order_id,
        product_id
      `)
      .eq("ticket_number", ticketNumber)
      .eq("customer_id", customer.id)
      .maybeSingle();

    if (ticketError) {
      console.error("Ticket lookup error:", ticketError);

      return NextResponse.json(
        {
          success: false,
          error: "Unable to retrieve support ticket.",
        },
        { status: 500 }
      );
    }

    if (!ticket) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid ticket number or phone number.",
        },
        { status: 401 }
      );
    }

    // Get related order
    let order = null;

    if (ticket.order_id) {
      const { data: orderData, error: orderError } = await supabase
        .from("orders")
        .select(`
          id,
          order_number,
          order_status,
          tracking_number,
          courier,
          expected_delivery
        `)
        .eq("id", ticket.order_id)
        .eq("customer_id", customer.id)
        .maybeSingle();

      if (orderError) {
        console.error("Order lookup error:", orderError);

        return NextResponse.json(
          {
            success: false,
            error: "Unable to retrieve related order.",
          },
          { status: 500 }
        );
      }

      order = orderData;
    }

    // Get related product
    let product = null;

    if (ticket.product_id) {
      const { data: productData, error: productError } = await supabase
        .from("products")
        .select(`
          id,
          name,
          image_url
        `)
        .eq("id", ticket.product_id)
        .maybeSingle();

      if (productError) {
        console.error("Product lookup error:", productError);

        return NextResponse.json(
          {
            success: false,
            error: "Unable to retrieve related product.",
          },
          { status: 500 }
        );
      }

      product = productData;
    }

    // Get attachments
    const { data: attachments, error: attachmentError } = await supabase
      .from("ticket_attachments")
      .select(`
        id,
        file_name,
        file_type,
        file_url,
        created_at
      `)
      .eq("ticket_id", ticket.id)
      .order("created_at", { ascending: true });

    if (attachmentError) {
      console.error("Attachment lookup error:", attachmentError);

      return NextResponse.json(
        {
          success: false,
          error: "Unable to retrieve ticket attachments.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      ticket: {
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
      },
      customer: {
        name: customer.name,
        email: customer.email,
      },
      order,
      product,
      attachments: attachments ?? [],
    });
  } catch (error) {
    console.error("Ticket lookup API error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Something went wrong while retrieving the ticket.",
      },
      { status: 500 }
    );
  }
}