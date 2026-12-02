import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceRoleKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error("Missing Supabase server environment variables.");
}

const supabase = createClient(
  supabaseUrl,
  supabaseServiceRoleKey
);

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const ticketId = formData.get("ticketId");
    const orderNumber = formData.get("orderNumber");
    const phone = formData.get("phone");
    const file = formData.get("file");

    if (
      typeof ticketId !== "string" ||
      typeof orderNumber !== "string" ||
      typeof phone !== "string" ||
      !(file instanceof File)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing attachment information.",
        },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "The selected file is empty.",
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          error: "Image must be smaller than 5 MB.",
        },
        { status: 400 }
      );
    }

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Only JPG, PNG, and WebP images are supported.",
        },
        { status: 400 }
      );
    }

    // Verify customer.
    const { data: customer, error: customerError } =
      await supabase
        .from("customers")
        .select("id")
        .eq("phone", phone.trim())
        .maybeSingle();

    if (customerError) {
      console.error(
        "Attachment customer verification error:",
        customerError
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to verify your details.",
        },
        { status: 500 }
      );
    }

    if (!customer) {
      return NextResponse.json(
        {
          success: false,
          error: "We couldn't verify your details.",
        },
        { status: 401 }
      );
    }

    // Verify order belongs to customer.
    const { data: order, error: orderError } =
      await supabase
        .from("orders")
        .select("id")
        .eq("order_number", orderNumber.trim())
        .eq("customer_id", customer.id)
        .maybeSingle();

    if (orderError) {
      console.error(
        "Attachment order verification error:",
        orderError
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to verify the order.",
        },
        { status: 500 }
      );
    }

    if (!order) {
      return NextResponse.json(
        {
          success: false,
          error: "We couldn't verify your order.",
        },
        { status: 401 }
      );
    }

    // Verify ticket belongs to this customer and order.
    const { data: ticket, error: ticketError } =
      await supabase
        .from("support_tickets")
        .select("id, customer_id, order_id")
        .eq("id", ticketId)
        .eq("customer_id", customer.id)
        .eq("order_id", order.id)
        .maybeSingle();

    if (ticketError) {
      console.error(
        "Attachment ticket verification error:",
        ticketError
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to verify the support ticket.",
        },
        { status: 500 }
      );
    }

    if (!ticket) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid support ticket.",
        },
        { status: 401 }
      );
    }

    const extension =
      file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
          ? "webp"
          : "jpg";

    const fileName = `${crypto.randomUUID()}.${extension}`;

    const storagePath =
      `${customer.id}/${order.id}/${ticket.id}/${fileName}`;

    const fileBuffer = await file.arrayBuffer();

    const { error: uploadError } =
      await supabase.storage
        .from("ticket-attachments")
        .upload(storagePath, fileBuffer, {
          contentType: file.type,
          upsert: false,
        });

    if (uploadError) {
      console.error(
        "Ticket attachment upload error:",
        uploadError
      );

      return NextResponse.json(
        {
          success: false,
          error: "Unable to upload the image.",
        },
        { status: 500 }
      );
    }

    const { data: attachment, error: attachmentError } =
      await supabase
        .from("ticket_attachments")
        .insert({
          ticket_id: ticket.id,
          file_url: storagePath,
          file_name: file.name,
          file_type: file.type,
        })
        .select(
          `
          id,
          ticket_id,
          file_url,
          file_name,
          file_type,
          created_at
        `
        )
        .single();

    if (attachmentError) {
      console.error(
        "Ticket attachment record error:",
        attachmentError
      );

      // Remove uploaded file if DB record creation failed.
      await supabase.storage
        .from("ticket-attachments")
        .remove([storagePath]);

      return NextResponse.json(
        {
          success: false,
          error: "Unable to save the image attachment.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Image uploaded successfully.",
        attachment,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "Ticket attachment API error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error: "Something went wrong while uploading the image.",
      },
      { status: 500 }
    );
  }
}