"use client";

import {
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { ChangeEvent, FormEvent, useState } from "react";
import { useSearchParams } from "next/navigation";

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

export default function NewSupportTicketPage() {
  const searchParams = useSearchParams();

  const [orderNumber, setOrderNumber] = useState(
    searchParams.get("orderNumber") ?? ""
  );
  const [phone, setPhone] = useState(searchParams.get("phone") ?? "");

  const [issueType, setIssueType] = useState(
    searchParams.get("issueType") ?? ""
  );

  const [subject, setSubject] = useState(
    searchParams.get("subject") ?? ""
  );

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

    if (!selectedFile) {
      return;
    }

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(
        selectedFile.type
      )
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

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreview(objectUrl);
  };

  const submitTicket = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/support/tickets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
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
        throw new Error(
          data.error || "Unable to create support ticket."
        );
      }

      const createdTicketNumber =
        data.ticketNumber ||
        data.ticket?.ticket_number ||
        "";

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
          {
            method: "POST",
            body: formData,
          }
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

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );

      return;
    }

    setLoading(false);
    setUploading(false);
  };

  if (ticketNumber) {
    return (
      <main className="min-h-screen bg-slate-950 px-6 py-12 text-white">
        <div className="mx-auto max-w-2xl">
          <div className="rounded-2xl border border-white/10 bg-slate-900 p-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10">
              <CheckCircle2 className="h-8 w-8 text-emerald-400" />
            </div>

            <h1 className="mt-6 text-3xl font-bold">
              Support request submitted
            </h1>

            <p className="mt-3 text-slate-400">
              Your issue has been sent to our support team.
            </p>

            <div className="mt-8 rounded-xl border border-white/10 bg-slate-950 p-5">
              <p className="text-sm text-slate-500">
                Ticket Number
              </p>

              <p className="mt-2 text-2xl font-bold tracking-wide">
                {ticketNumber}
              </p>
            </div>

            <p className="mt-6 text-sm leading-6 text-slate-400">
              Keep this ticket number to track the progress of your
              support request.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href={`/support/ticket?ticketNumber=${encodeURIComponent(
                  ticketNumber
                )}&phone=${encodeURIComponent(phone)}`}
                className="flex-1 rounded-lg bg-white px-5 py-3 text-center font-semibold text-slate-950 transition hover:bg-slate-200"
              >
                Track Ticket
              </Link>

              <Link
                href="/support"
                className="flex-1 rounded-lg border border-white/10 px-5 py-3 text-center font-semibold transition hover:bg-white/5"
              >
                Back to Support
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-white">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/support"
          className="mb-8 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to AI Support
        </Link>

        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Customer Support
          </p>

          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
            Raise a support ticket
          </h1>

          <p className="mt-3 max-w-2xl leading-7 text-slate-400">
            Tell us what went wrong and our support team will review
            your request.
          </p>
        </div>

        <form
          onSubmit={submitTicket}
          className="space-y-6 rounded-2xl border border-white/10 bg-slate-900 p-6 sm:p-8"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Order Number
              </label>

              <input
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="MM000005"
                required
                className="w-full rounded-lg border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-white/30"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Registered Phone Number
              </label>

              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876500004"
                required
                className="w-full rounded-lg border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-white/30"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Issue Type
            </label>

            <select
              value={issueType}
              onChange={(e) => setIssueType(e.target.value)}
              required
              className="w-full rounded-lg border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-white/30"
            >
              <option value="">Select an issue</option>

              {issueTypes.map((issue) => (
                <option
                  key={issue.value}
                  value={issue.value}
                >
                  {issue.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Subject
            </label>

            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="What went wrong?"
              required
              className="w-full rounded-lg border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-white/30"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Description
            </label>

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue in detail..."
              required
              rows={6}
              className="w-full resize-none rounded-lg border border-white/10 bg-slate-950 px-4 py-3 text-sm leading-6 outline-none transition focus:border-white/30"
            />

            <p className="mt-2 text-xs text-slate-500">
              Minimum 10 characters.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Evidence Image{" "}
              <span className="font-normal text-slate-500">
                (optional)
              </span>
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-slate-950 px-6 py-8 text-center transition hover:border-white/30">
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

                  <p className="mt-4 text-sm text-slate-400">
                    Click to replace image
                  </p>
                </div>
              ) : (
                <>
                  <ImagePlus className="h-8 w-8 text-slate-500" />

                  <p className="mt-3 text-sm font-medium">
                    Upload evidence
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    JPG, PNG or WebP · Maximum 5 MB
                  </p>
                </>
              )}
            </label>
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || uploading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 font-semibold text-slate-950 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading || uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />

                {uploading
                  ? "Uploading evidence..."
                  : "Submitting ticket..."}
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Submit Support Ticket
              </>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}