import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type RouteContext = {
  params: Promise<{
    ticketId: string;
  }>;
};

async function getAdminClient(request: NextRequest) {
  const authHeader = request.headers.get("authorization");

  if (!authHeader?.startsWith("Bearer ")) {
    return {
      error: NextResponse.json(
        {
          success: false,
          error: "Missing authentication token.",
        },
        { status: 401 }
      ),
    };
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
    return {
      error: NextResponse.json(
        {
          success: false,
          error: "Server configuration is incomplete.",
        },
        { status: 500 }
      ),
    };
  }

  // Validate user session.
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
    return {
      error: NextResponse.json(
        {
          success: false,
          error: "Invalid authentication session.",
        },
        { status: 401 }
      ),
    };
  }

  // Server-only client.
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

  // Verify admin.
  const { data: adminProfile, error: adminError } =
    await adminClient
      .from("admin_profiles")
      .select("id, email, role")
      .eq("id", user.id)
      .eq("role", "admin")
      .maybeSingle();

  if (adminError) {
    console.error(
      "Admin profile query failed:",
      adminError
    );

    return {
      error: NextResponse.json(
        {
          success: false,
          error: "Unable to verify admin privileges.",
        },
        { status: 500 }
      ),
    };
  }

  if (!adminProfile) {
    return {
      error: NextResponse.json(
        {
          success: false,
          error: "Admin access denied.",
        },
        { status: 403 }
      ),
    };
  }

  return {
    adminClient,
    user,
  };
}

export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const auth = await getAdminClient(request);

    if ("error" in auth) {
      return auth.error;
    }

    const { adminClient } = auth;

    const { ticketId } = await context.params;

    if (!ticketId) {
      return NextResponse.json(
        {
          success: false,
          error: "Ticket ID is required.",
        },
        { status: 400 }
      );
    }

    // Fetch ticket.
    const { data: ticket, error: ticketError } =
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
        .eq("id", ticketId)
        .maybeSingle();

    if (ticketError) {
      console.error(
        "Ticket query failed:",
        ticketError
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to retrieve ticket.",
        },
        { status: 500 }
      );
    }

    if (!ticket) {
      return NextResponse.json(
        {
          success: false,
          error: "Ticket not found.",
        },
        { status: 404 }
      );
    }

    // Fetch related records.
    const [
      customerResult,
      orderResult,
      productResult,
      attachmentsResult,
    ] = await Promise.all([
      ticket.customer_id
        ? adminClient
            .from("customers")
            .select(
              "id, name, email, phone"
            )
            .eq("id", ticket.customer_id)
            .maybeSingle()
        : Promise.resolve({
            data: null,
            error: null,
          }),

      ticket.order_id
        ? adminClient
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
              delivery_address
            `)
            .eq("id", ticket.order_id)
            .maybeSingle()
        : Promise.resolve({
            data: null,
            error: null,
          }),

      ticket.product_id
        ? adminClient
            .from("products")
            .select(`
              id,
              name,
              category,
              price,
              image_url,
              description,
              how_to_use
            `)
            .eq("id", ticket.product_id)
            .maybeSingle()
        : Promise.resolve({
            data: null,
            error: null,
          }),

      adminClient
        .from("ticket_attachments")
        .select(`
          id,
          file_url,
          file_name,
          file_type,
          created_at
        `)
        .eq("ticket_id", ticket.id)
        .order("created_at", {
          ascending: true,
        }),
    ]);

    if (
      customerResult.error ||
      orderResult.error ||
      productResult.error ||
      attachmentsResult.error
    ) {
      console.error(
        "Related ticket data query failed:",
        {
          customerError: customerResult.error,
          orderError: orderResult.error,
          productError: productResult.error,
          attachmentsError:
            attachmentsResult.error,
        }
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to retrieve ticket details.",
        },
        { status: 500 }
      );
    }

    // Generate temporary signed URLs for private evidence.
    const attachments = [];

    for (const attachment of attachmentsResult.data ?? []) {
      const { data: signedUrlData, error: signedUrlError } =
        await adminClient.storage
          .from("ticket-attachments")
          .createSignedUrl(
            attachment.file_url,
            60 * 10
          );

      if (signedUrlError) {
        console.error(
          "Signed URL generation failed:",
          signedUrlError
        );

        attachments.push({
          id: attachment.id,
          fileName: attachment.file_name,
          fileType: attachment.file_type,
          createdAt: attachment.created_at,
          url: null,
        });

        continue;
      }

      attachments.push({
        id: attachment.id,
        fileName: attachment.file_name,
        fileType: attachment.file_type,
        createdAt: attachment.created_at,
        url: signedUrlData.signedUrl,
      });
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

        customer: customerResult.data
          ? {
              id: customerResult.data.id,
              name: customerResult.data.name,
              email: customerResult.data.email,
              phone: customerResult.data.phone,
            }
          : null,

        order: orderResult.data
          ? {
              id: orderResult.data.id,
              orderNumber:
                orderResult.data.order_number,
              orderDate:
                orderResult.data.order_date,
              paymentStatus:
                orderResult.data.payment_status,
              orderStatus:
                orderResult.data.order_status,
              trackingNumber:
                orderResult.data.tracking_number,
              courier:
                orderResult.data.courier,
              expectedDelivery:
                orderResult.data.expected_delivery,
              deliveryAddress:
                orderResult.data.delivery_address,
            }
          : null,

        product: productResult.data
          ? {
              id: productResult.data.id,
              name: productResult.data.name,
              category:
                productResult.data.category,
              price: productResult.data.price,
              imageUrl:
                productResult.data.image_url,
              description:
                productResult.data.description,
              howToUse:
                productResult.data.how_to_use,
            }
          : null,

        attachments,
      },
    });
  } catch (error) {
    console.error(
      "Admin ticket detail GET error:",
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

export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const auth = await getAdminClient(request);

    if ("error" in auth) {
      return auth.error;
    }

    const { adminClient } = auth;

    const { ticketId } = await context.params;

    if (!ticketId) {
      return NextResponse.json(
        {
          success: false,
          error: "Ticket ID is required.",
        },
        { status: 400 }
      );
    }

    const body = await request.json();

    const allowedStatuses = [
      "OPEN",
      "UNDER_REVIEW",
      "IN_PROGRESS",
      "RESOLVED",
      "CLOSED",
    ];

    const allowedPriorities = [
      "URGENT",
      "HIGH",
      "MEDIUM",
      "LOW",
    ];

    const updates: Record<string, unknown> = {};

    if (body.status !== undefined) {
      if (
        !allowedStatuses.includes(body.status)
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid ticket status.",
          },
          { status: 400 }
        );
      }

      updates.status = body.status;
    }

    if (body.priority !== undefined) {
      if (
        !allowedPriorities.includes(
          body.priority
        )
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid ticket priority.",
          },
          { status: 400 }
        );
      }

      updates.priority = body.priority;
    }

    if (body.adminNotes !== undefined) {
      if (
        body.adminNotes !== null &&
        typeof body.adminNotes !== "string"
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid admin notes.",
          },
          { status: 400 }
        );
      }

      updates.admin_notes =
        body.adminNotes;
    }

    if (
      Object.keys(updates).length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "No valid updates provided.",
        },
        { status: 400 }
      );
    }

    // Automatically set resolved_at when resolved/closed.
    if (
      body.status === "RESOLVED" ||
      body.status === "CLOSED"
    ) {
      updates.resolved_at =
        new Date().toISOString();
    }

    // If reopened, clear resolved_at.
    if (
      body.status === "OPEN" ||
      body.status === "UNDER_REVIEW" ||
      body.status === "IN_PROGRESS"
    ) {
      updates.resolved_at = null;
    }

    updates.updated_at =
      new Date().toISOString();

    const {
      data: updatedTicket,
      error: updateError,
    } = await adminClient
      .from("support_tickets")
      .update(updates)
      .eq("id", ticketId)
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
        resolved_at
      `)
      .maybeSingle();

    if (updateError) {
      console.error(
        "Ticket update failed:",
        updateError
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to update ticket.",
        },
        { status: 500 }
      );
    }

    if (!updatedTicket) {
      return NextResponse.json(
        {
          success: false,
          error: "Ticket not found.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      ticket: updatedTicket,
    });
  } catch (error) {
    console.error(
      "Admin ticket PATCH error:",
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