"use client";

import {
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { ChangeEvent, FormEvent, Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const issueTypes = [
  { value: "DAMAGED_PRODUCT", label: "Damaged Product" },
  { value: "WRONG_PRODUCT", label: "Wrong Product" },
  { value: "MISSING_PRODUCT", label: "Missing Product" },
  { value: "ORDER_NOT_RECEIVED", label: "Order Not Received" },
  { value: "DELIVERY_ISSUE", label: "Delivery Issue" },
  { value: "REFUND", label: "Refund" },
  { value: "RETURN", label: "Return" },
  { value: "OTHER", label: "Other" },
];

function NewSupportTicketForm() {
  const searchParams = useSearchParams();

  const [orderNumber, setOrderNumber] = useState(
    searchParams.get("orderNumber") ?? ""
  );
  const [phone, setPhone] = useState(searchParams.get("phone") ?? "");
  const [issueType, setIssueType] = useState(
    searchParams.get("issueType") ?? ""
  );
  const [subject, setSubject] = useState(searchParams.get("subject") ?? "");
  const [description, setDescription] = useState(
    searchParams.get("description") ?? ""
  );

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [ticketNumber, setTicketNumber] = useState("");

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(selectedFile.type)
    ) {
      setError("Only JPG, PNG and WebP images are allowed.");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5 MB.");
      return;
    }

    setError("");
    setFile(selectedFile);
    setPreview(URL.createObjectURL(selectedFile));
  };

  const submitTicket = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber: orderNumber.trim(),
          phone: phone.trim(),
          issueType,
          subject: subject.trim(),
          description: description.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to create support ticket.");
      }

      const createdTicketNumber =
        data.ticketNumber || data.ticket?.ticket_number || "";

      setTicketNumber(createdTicketNumber);

      if (file && data.ticket?.id) {
        setUploading(true);

        const formData = new FormData();
        formData.append("ticketId", data.ticket.id);
        formData.append("orderNumber", orderNumber.trim());
        formData.append("phone", phone.trim());
        formData.append("file", file);

        const uploadResponse = await fetch(
          "/api/support/tickets/attachments",
          { method: "POST", body: formData }
        );

        const uploadData = await uploadResponse.json();

        if (!uploadResponse.ok) {
          throw new Error(
            uploadData.error ||
              "Ticket created, but the evidence image could not be uploaded."
          );
        }

        setUploading(false);
      }
    } catch (err) {
      setLoading(false);
      setUploading(false);
      setError(err instanceof Error ? err.message : "Something went wrong.");
      return;
    }

    setLoading(false);
    setUploading(false);
  };

  if (ticketNumber) {
    return (
      <main className="flex min-h-screen flex-col bg-atmosphere">
        <SiteHeader />
        <div className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-12 sm:px-6">
          <div className="w-full animate-fade-up rounded-2xl border border-border/70 bg-card p-8 text-center shadow-[0_20px_50px_-40px_oklch(0.35_0.05_220_/_0.4)]">
            <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-500/10">
              <CheckCircle2 className="size-8 text-emerald-600" />
            </div>

            <h1 className="mt-6 font-heading text-3xl font-semibold tracking-tight">
              Support request submitted
            </h1>
            <p className="mt-3 text-muted-foreground">
              Your issue has been sent to our support team.
            </p>

            <div className="mt-8 rounded-xl border border-border/70 bg-muted/40 p-5">
              <p className="text-sm text-muted-foreground">Ticket number</p>
              <p className="mt-2 font-heading text-2xl font-semibold tracking-wide">
                {ticketNumber}
              </p>
            </div>

            <p className="mt-6 text-sm leading-6 text-muted-foreground">
              Keep this ticket number to track the progress of your request.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild className="flex-1">
                <Link
                  href={`/support/ticket?ticketNumber=${encodeURIComponent(
                    ticketNumber
                  )}&phone=${encodeURIComponent(phone)}`}
                >
                  Track ticket
                </Link>
              </Button>
              <Button asChild variant="outline" className="flex-1">
                <Link href="/support">Back to support</Link>
              </Button>
            </div>
          </div>
        </div>
        <SiteFooter />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col bg-atmosphere">
      <SiteHeader />

      <div className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6">
        <Link
          href="/support"
          className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to AI support
        </Link>

        <div className="mb-8 animate-fade-up">
          <p className="text-sm font-medium text-primary">Customer support</p>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            Raise a support ticket
          </h1>
          <p className="mt-3 max-w-xl leading-7 text-muted-foreground">
            Tell us what went wrong and our support team will review your
            request.
          </p>
        </div>

        <form
          onSubmit={submitTicket}
          className="flex flex-col gap-6 rounded-2xl border border-border/70 bg-card p-6 shadow-[0_20px_50px_-40px_oklch(0.35_0.05_220_/_0.4)] sm:p-8"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium">Order number</label>
              <Input
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="MM000005"
                required
                className="h-11"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium">
                Registered phone number
              </label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876500004"
                required
                className="h-11"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">Issue type</label>
            <select
              value={issueType}
              onChange={(e) => setIssueType(e.target.value)}
              required
              className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Select an issue</option>
              {issueTypes.map((issue) => (
                <option key={issue.value} value={issue.value}>
                  {issue.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">Subject</label>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="What went wrong?"
              required
              className="h-11"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue in detail..."
              required
              rows={6}
              className="resize-none"
            />
            <p className="text-xs text-muted-foreground">
              Minimum 10 characters.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">
              Evidence image{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 px-6 py-8 text-center transition hover:border-primary/40 hover:bg-muted/50">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />

              {preview ? (
                <div className="w-full">
                  <img
                    src={preview}
                    alt="Evidence preview"
                    className="mx-auto max-h-64 rounded-lg object-contain"
                  />
                  <p className="mt-4 text-sm text-muted-foreground">
                    Click to replace image
                  </p>
                </div>
              ) : (
                <>
                  <ImagePlus className="size-8 text-muted-foreground" />
                  <p className="mt-3 text-sm font-medium">Upload evidence</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    JPG, PNG or WebP · Maximum 5 MB
                  </p>
                </>
              )}
            </label>
          </div>

          {error && (
            <div className="rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <Button
            type="submit"
            disabled={loading || uploading}
            className="h-12 w-full"
          >
            {loading || uploading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                {uploading ? "Uploading evidence..." : "Submitting ticket..."}
              </>
            ) : (
              <>
                <Upload className="size-4" />
                Submit support ticket
              </>
            )}
          </Button>
        </form>
      </div>

      <SiteFooter />
    </main>
  );
}

export default function NewSupportTicketPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-atmosphere text-sm text-muted-foreground">
          Loading…
        </main>
      }
    >
      <NewSupportTicketForm />
    </Suspense>
  );
}
