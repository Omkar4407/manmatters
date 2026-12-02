import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendAdminTicketNotification } from "@/lib/email/admin-notification";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
}

if (!serviceRoleKey) {
  throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

const VALID_TICKET_TYPES = [
  "DAMAGED_PRODUCT",
  "WRONG_PRODUCT",
  "MISSING_PRODUCT",
  "ORDER_NOT_RECEIVED",
  "DELIVERY_ISSUE",
  "REFUND",
  "RETURN",
  "OTHER",
] as const;

type TicketType = (typeof VALID_TICKET_TYPES)[number];

function getPriority(issueType: TicketType) {
  switch (issueType) {
    case "DAMAGED_PRODUCT":
    case "WRONG_PRODUCT":
    case "MISSING_PRODUCT":
    case "ORDER_NOT_RECEIVED":
      return "HIGH";

    case "DELIVERY_ISSUE":
    case "REFUND":
    case "RETURN":
      return "MEDIUM";

    default:
      return "MEDIUM";
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      orderNumber,
      phone,
      issueType,
      subject,
      description,
      productId,
    } = body;

    // ---------------------------------------------
    // 1. Validate required fields
    // ---------------------------------------------

    if (
      !orderNumber ||
      !phone ||
      !issueType ||
      !subject ||
      !description
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------------------
    // 2. Validate ticket type
    // ---------------------------------------------

    if (
      !VALID_TICKET_TYPES.includes(
        issueType as TicketType
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid issue type.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------------------
    // 3. Validate description
    // ---------------------------------------------

    if (description.trim().length < 10) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Please provide at least 10 characters describing the issue.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------------------
    // 4. Find customer using phone
    // ---------------------------------------------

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
          error: "Unable to verify customer.",
        },
        { status: 500 }
      );
    }

    if (!customer) {
      return NextResponse.json(
        {
          success: false,
          error:
            "We could not verify the customer details.",
        },
        { status: 401 }
      );
    }

    // ---------------------------------------------
    // 5. Find order belonging to customer
    // ---------------------------------------------

    const { data: order, error: orderError } =
      await supabase
        .from("orders")
        .select(
          `
          id,
          order_number,
          customer_id
        `
        )
        .eq("order_number", orderNumber)
        .eq("customer_id", customer.id)
        .maybeSingle();

    if (orderError) {
      console.error(
        "Order lookup error:",
        orderError
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to verify order.",
        },
        { status: 500 }
      );
    }

    if (!order) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Order not found or does not belong to this customer.",
        },
        { status: 404 }
      );
    }

    // ---------------------------------------------
    // 6. Prevent duplicate active tickets
    // ---------------------------------------------

    const { data: existingTicket, error: existingError } =
      await supabase
        .from("support_tickets")
        .select(
          `
          id,
          ticket_number,
          status
        `
        )
        .eq("order_id", order.id)
        .eq("type", issueType)
        .in("status", [
          "OPEN",
          "UNDER_REVIEW",
          "IN_PROGRESS",
        ])
        .maybeSingle();

    if (existingError) {
      console.error(
        "Existing ticket lookup error:",
        existingError
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to check existing support tickets.",
        },
        { status: 500 }
      );
    }

    if (existingTicket) {
      return NextResponse.json(
        {
          success: false,
          error:
            "An active support ticket already exists for this issue.",
          ticketNumber: existingTicket.ticket_number,
        },
        { status: 409 }
      );
    }

    // ---------------------------------------------
    // 7. Find product if provided
    // ---------------------------------------------

    let product = null;

    if (productId) {
      const { data: productData, error: productError } =
        await supabase
          .from("products")
          .select(
            `
            id,
            name
          `
          )
          .eq("id", productId)
          .maybeSingle();

      if (productError) {
        console.error(
          "Product lookup error:",
          productError
        );

        return NextResponse.json(
          {
            success: false,
            error: "Unable to verify product.",
          },
          { status: 500 }
        );
      }

      product = productData;
    }

    // ---------------------------------------------
    // 8. Determine priority
    // ---------------------------------------------

    const priority = getPriority(
      issueType as TicketType
    );

    // ---------------------------------------------
    // 9. Create support ticket
    // ---------------------------------------------

    const { data: ticket, error: ticketError } =
      await supabase
        .from("support_tickets")
        .insert({
          customer_id: customer.id,
          order_id: order.id,
          product_id: product?.id ?? null,
          type: issueType,
          priority,
          status: "OPEN",
          subject: subject.trim(),
          description: description.trim(),
        })
        .select(
          `
          id,
          ticket_number,
          type,
          priority,
          status,
          subject,
          description,
          created_at
        `
        )
        .single();

    if (ticketError) {
      console.error(
        "Support ticket creation error:",
        ticketError
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to create support ticket.",
        },
        { status: 500 }
      );
    }

    // ---------------------------------------------
    // 10. Send admin email notification
    // ---------------------------------------------

    try {
      await sendAdminTicketNotification({
        ticketNumber: ticket.ticket_number,
        issueType: ticket.type,
        priority: ticket.priority,
        subject: ticket.subject,
        description: ticket.description,

        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: customer.phone,

        orderNumber: order.order_number,
        productName: product?.name ?? null,

        // Evidence is uploaded separately after
        // ticket creation.
        hasEvidence: false,
      });
    } catch (emailError) {
      // Email failure should NOT cause the ticket
      // creation itself to fail.
      console.error(
        "Admin notification email failed:",
        emailError
      );
    }

    // ---------------------------------------------
    // 11. Return successful response
    // ---------------------------------------------

    return NextResponse.json(
      {
        success: true,
        message: "Support ticket created successfully.",
    
        // Keep this at the top level as well.
        ticketNumber: ticket.ticket_number,
    
        ticket: {
          id: ticket.id,
          ticketNumber: ticket.ticket_number,
          type: ticket.type,
          priority: ticket.priority,
          status: ticket.status,
          subject: ticket.subject,
          description: ticket.description,
          createdAt: ticket.created_at,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "Unexpected support ticket API error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error: "Something went wrong while creating the support ticket.",
      },
      { status: 500 }
    );
  }
}