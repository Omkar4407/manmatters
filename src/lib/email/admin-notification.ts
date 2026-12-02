import { resend } from "./resend";

type AdminTicketNotificationData = {
  ticketNumber: string;
  issueType: string;
  priority: string;
  subject: string;
  description: string;

  customerName: string;
  customerEmail: string;
  customerPhone: string;

  orderNumber: string;
  productName?: string | null;

  hasEvidence: boolean;
};

const issueLabels: Record<string, string> = {
  DAMAGED_PRODUCT: "Damaged Product",
  WRONG_PRODUCT: "Wrong Product",
  MISSING_PRODUCT: "Missing Product",
  ORDER_NOT_RECEIVED: "Order Not Received",
  DELIVERY_ISSUE: "Delivery Issue",
  REFUND: "Refund",
  RETURN: "Return",
  OTHER: "Other",
};

export async function sendAdminTicketNotification(
  data: AdminTicketNotificationData
) {
  const adminEmail =
    process.env.ADMIN_NOTIFICATION_EMAIL;

  if (!adminEmail) {
    throw new Error(
      "Missing ADMIN_NOTIFICATION_EMAIL"
    );
  }

  const issueLabel =
    issueLabels[data.issueType] ??
    data.issueType;

  const priorityLabel =
    data.priority.charAt(0) +
    data.priority.slice(1).toLowerCase();

  const { data: emailData, error } =
    await resend.emails.send({
      from:
        "Man Matters Customer Care <onboarding@resend.dev>",
      to: adminEmail,
      subject: `[${priorityLabel}] New Support Ticket ${data.ticketNumber}`,

      html: `
        <div style="font-family: Arial, sans-serif; max-width: 680px; margin: 0 auto; padding: 24px;">
          
          <h2 style="margin-bottom: 8px;">
            New Customer Support Ticket
          </h2>

          <p style="color: #666; margin-top: 0;">
            A new customer issue requires attention.
          </p>

          <div style="border: 1px solid #ddd; border-radius: 8px; padding: 20px; margin-top: 20px;">
            
            <h3 style="margin-top: 0;">
              ${data.ticketNumber}
            </h3>

            <p>
              <strong>Issue:</strong>
              ${issueLabel}
            </p>

            <p>
              <strong>Priority:</strong>
              ${priorityLabel}
            </p>

            <p>
              <strong>Subject:</strong>
              ${escapeHtml(data.subject)}
            </p>

            <p>
              <strong>Description:</strong>
            </p>

            <div style="background: #f7f7f7; padding: 12px; border-radius: 6px; white-space: pre-wrap;">
              ${escapeHtml(data.description)}
            </div>
          </div>

          <div style="border: 1px solid #ddd; border-radius: 8px; padding: 20px; margin-top: 20px;">
            
            <h3 style="margin-top: 0;">
              Customer
            </h3>

            <p>
              <strong>Name:</strong>
              ${escapeHtml(data.customerName)}
            </p>

            <p>
              <strong>Email:</strong>
              ${escapeHtml(data.customerEmail)}
            </p>

            <p>
              <strong>Phone:</strong>
              ${escapeHtml(data.customerPhone)}
            </p>
          </div>

          <div style="border: 1px solid #ddd; border-radius: 8px; padding: 20px; margin-top: 20px;">
            
            <h3 style="margin-top: 0;">
              Order
            </h3>

            <p>
              <strong>Order:</strong>
              ${escapeHtml(data.orderNumber)}
            </p>

            ${
              data.productName
                ? `
                  <p>
                    <strong>Product:</strong>
                    ${escapeHtml(data.productName)}
                  </p>
                `
                : ""
            }

            <p>
              <strong>Evidence:</strong>
              ${
                data.hasEvidence
                  ? "Customer uploaded evidence."
                  : "No evidence uploaded."
              }
            </p>
          </div>

          <div style="margin-top: 24px;">
            <a
              href="http://localhost:3000/admin/tickets"
              style="display: inline-block; background: #111; color: white; text-decoration: none; padding: 12px 18px; border-radius: 6px;"
            >
              Open Admin Dashboard
            </a>
          </div>

        </div>
      `,
    });

  if (error) {
    console.error(
      "Resend email error:",
      error
    );

    throw new Error(
      "Unable to send admin notification email."
    );
  }

  return emailData;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}