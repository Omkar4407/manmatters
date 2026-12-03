"use client";

import {
  ArrowLeft,
  Bot,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Send,
  ShieldCheck,
  Ticket,
  User,
} from "lucide-react";

import Link from "next/link";
import {
  FormEvent,
  useState,
} from "react";

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
  seriousIssue?: boolean;
};

export default function SupportPage() {
  const [message, setMessage] =
    useState("");

  const [orderNumber, setOrderNumber] =
    useState("");

  const [phone, setPhone] =
    useState("");

  const [messages, setMessages] =
    useState<Message[]>([
      {
        id: 1,
        role: "assistant",
        content:
          "Hi! I'm the Man Matters support assistant. I can help with your order, product usage, ingredients, delivery and common questions. How can I help you today?",
      },
    ]);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [seriousIssue, setSeriousIssue] =
    useState(false);

  async function sendMessage(
    event: FormEvent
  ) {
    event.preventDefault();

    const trimmed =
      message.trim();

    if (!trimmed || loading) {
      return;
    }

    setError("");
    setSeriousIssue(false);

    const userMessage: Message = {
      id: Date.now(),
      role: "user",
      content: trimmed,
    };

    setMessages((previous) => [
      ...previous,
      userMessage,
    ]);

    setMessage("");
    setLoading(true);

    try {
      const response =
        await fetch(
          "/api/ai/chat",
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              message: trimmed,
              orderNumber:
                orderNumber.trim() ||
                undefined,
              phone:
                phone.trim() ||
                undefined,
            }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ||
            "Unable to get an AI response."
        );
      }

      const assistantMessage: Message = {
        id:
          Date.now() + 1,
        role: "assistant",
        content:
          data.answer,
        seriousIssue:
          data.seriousIssue,
      };

      setMessages(
        (previous) => [
          ...previous,
          assistantMessage,
        ]
      );

      if (
        data.seriousIssue
      ) {
        setSeriousIssue(true);
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      {/* Header */}

      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>

          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-950">
              <Bot className="h-5 w-5" />
            </div>

            <div>
              <p className="text-sm font-semibold">
                Man Matters Support
              </p>

              <p className="text-xs text-slate-500">
                AI assistant
              </p>
            </div>
          </div>

          <Link
            href="/support/ticket"
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            <Ticket className="h-4 w-4" />
            Track Ticket
          </Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_320px]">
        {/* Chat */}

        <section className="flex min-h-[700px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900/50">
          {/* Chat header */}

          <div className="border-b border-white/10 bg-slate-900 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
                <MessageCircle className="h-5 w-5" />
              </div>

              <div>
                <h1 className="font-semibold">
                  Ask us anything
                </h1>

                <p className="text-xs text-slate-500">
                  Product and order support
                </p>
              </div>
            </div>
          </div>

          {/* Messages */}

          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            {messages.map(
              (item) => (
                <div
                  key={item.id}
                  className={`flex gap-3 ${
                    item.role ===
                    "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  {item.role ===
                    "assistant" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-slate-950">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                      item.role ===
                      "user"
                        ? "bg-white text-slate-950"
                        : "border border-white/10 bg-slate-800 text-slate-200"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">
                      {item.content}
                    </p>

                    {item.seriousIssue && (
                      <div className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/10 p-3">
                        <p className="text-xs font-semibold text-amber-300">
                          Human support recommended
                        </p>

                        <p className="mt-1 text-xs leading-5 text-amber-100/70">
                          This issue may require
                          review by our support
                          team.
                        </p>

                        <Link
  href={
    orderNumber.trim()
      ? `/support/ticket/new?orderNumber=${encodeURIComponent(
          orderNumber.trim()
        )}&phone=${encodeURIComponent(phone.trim())}`
      : "/support/ticket/new"
  }
  className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-slate-200"
>
  Raise Support Ticket
</Link>
                      </div>
                    )}
                  </div>

                  {item.role ===
                    "user" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              )
            )}

            {loading && (
              <div className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-slate-950">
                  <Bot className="h-4 w-4" />
                </div>

                <div className="rounded-2xl border border-white/10 bg-slate-800 px-4 py-3">
                  <div className="flex items-center gap-2 text-sm text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Thinking...
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">
                {error}
              </div>
            )}
          </div>

          {/* Composer */}

          <div className="border-t border-white/10 bg-slate-900 p-4">
            <form
              onSubmit={sendMessage}
              className="flex gap-2"
            >
              <input
                value={message}
                onChange={(event) =>
                  setMessage(
                    event.target.value
                  )
                }
                placeholder="Ask about your order or product..."
                disabled={loading}
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-white/30"
              />

              <button
                type="submit"
                disabled={
                  loading ||
                  !message.trim()
                }
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-slate-950 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-3 text-center text-[11px] text-slate-600">
              AI responses are based on
              available product and order
              information.
            </p>
          </div>
        </section>

        {/* Sidebar */}

        <aside className="space-y-4">
          {/* Order context */}

          <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
                <ShieldCheck className="h-4 w-4" />
              </div>

              <div>
                <h2 className="text-sm font-semibold">
                  Order context
                </h2>

                <p className="text-xs text-slate-500">
                  Optional
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-5 text-slate-500">
              Add your order details so the
              assistant can answer questions
              about your specific delivery.
            </p>

            <div className="mt-4 space-y-3">
              <input
                value={orderNumber}
                onChange={(event) =>
                  setOrderNumber(
                    event.target.value
                  )
                }
                placeholder="Order number"
                className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-600 focus:border-white/30"
              />

              <input
                value={phone}
                onChange={(event) =>
                  setPhone(
                    event.target.value
                  )
                }
                placeholder="Registered phone"
                inputMode="numeric"
                className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-600 focus:border-white/30"
              />
            </div>

            <p className="mt-3 text-[11px] leading-4 text-slate-600">
              Example: MM000005 + your
              registered phone number.
            </p>
          </div>

          {/* Human support */}

          <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
                <Ticket className="h-4 w-4" />
              </div>

              <div>
                <h2 className="text-sm font-semibold">
                  Need a human?
                </h2>

                <p className="text-xs text-slate-500">
                  Serious issues
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-5 text-slate-500">
              For damaged, missing or wrong
              products, delivery problems,
              returns, refunds or serious
              reactions, raise a support ticket.
            </p>

            <Link
  href={
    orderNumber.trim()
      ? `/support/ticket/new?orderNumber=${encodeURIComponent(
          orderNumber.trim()
        )}&phone=${encodeURIComponent(phone.trim())}`
      : "/support/ticket/new"
  }
  className="inline-flex items-center justify-center rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-slate-200"
>
  Raise Support Ticket
</Link>
          </div>

          {/* Capabilities */}

          <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              I can help with
            </p>

            <div className="mt-4 space-y-3">
              {[
                "Product usage",
                "Ingredients",
                "Product information",
                "Order status",
                "Delivery & tracking",
                "Common questions",
              ].map(
                (item) => (
                  <div
                    key={item}
                    className="flex items-center gap-2 text-xs text-slate-400"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-slate-600" />
                    {item}
                  </div>
                )
              )}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}