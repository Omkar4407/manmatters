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
import { FormEvent, useEffect, useRef, useState } from "react";

import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
  seriousIssue?: boolean;
};

export default function SupportPage() {
  const aiChatEnabled =
    process.env.NEXT_PUBLIC_AI_CHAT_ENABLED === "true";

  const [message, setMessage] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: "assistant",
      content: aiChatEnabled
        ? "Hi! I'm the Man Matters support assistant. I can help with your order, product usage, ingredients, delivery and common questions. How can I help you today?"
        : "The AI assistant is available in the local development version only. This hosted demo uses a locally running AI model, so live chat is disabled here. You can still track orders and raise support tickets.",
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [seriousIssue, setSeriousIssue] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = scrollerRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [messages, loading]);

  async function sendMessage(event: FormEvent) {
    event.preventDefault();

    if (!aiChatEnabled) return;

    const trimmed = message.trim();
    if (!trimmed || loading) return;

    setError("");
    setSeriousIssue(false);

    const userMessage: Message = {
      id: Date.now(),
      role: "user",
      content: trimmed,
    };

    setMessages((previous) => [...previous, userMessage]);
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          orderNumber: orderNumber.trim() || undefined,
          phone: phone.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 503 || data?.unavailable) {
          throw new Error(
            data?.error ||
              "AI chat is unavailable on this hosted demo. You can still raise a support ticket."
          );
        }

        throw new Error(data?.error || "Unable to get an AI response.");
      }

      const assistantMessage: Message = {
        id: Date.now() + 1,
        role: "assistant",
        content: data.answer,
        seriousIssue: data.seriousIssue,
      };

      setMessages((previous) => [...previous, assistantMessage]);

      if (data.seriousIssue) {
        setSeriousIssue(true);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  const ticketHref = orderNumber.trim()
    ? `/support/ticket/new?orderNumber=${encodeURIComponent(
        orderNumber.trim()
      )}&phone=${encodeURIComponent(phone.trim())}`
    : "/support/ticket/new";

  return (
    <main className="min-h-screen bg-atmosphere">
      <header className="border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back
          </Link>

          <BrandMark className="hidden sm:inline-flex" />

          <Button asChild variant="outline" size="sm">
            <Link href="/support/ticket">
              <Ticket className="size-4" />
              Track ticket
            </Link>
          </Button>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_300px]">
        <section className="flex min-h-[min(70vh,720px)] flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[0_20px_50px_-40px_oklch(0.35_0.05_220_/_0.45)]">
          <div className="flex items-center gap-3 border-b border-border/60 px-5 py-4">
            <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <MessageCircle className="size-5" />
            </div>
            <div>
              <h1 className="font-heading font-semibold tracking-tight">
                Ask us anything
              </h1>
              <p className="text-xs text-muted-foreground">
                Product and order support
              </p>
            </div>
          </div>

          {!aiChatEnabled && (
            <div className="border-b border-amber-500/20 bg-amber-500/10 px-5 py-4">
              <div className="flex items-start gap-3">
                <Bot className="mt-0.5 size-5 shrink-0 text-amber-700" />
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    AI chat is unavailable on this hosted demo
                  </p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    The assistant runs on a locally hosted AI model. Live
                    conversations are available when running the project
                    locally. You can still track your order or submit a
                    support ticket below.
                  </p>
                  <Button asChild size="sm" className="mt-3">
                    <Link href={ticketHref}>Raise support ticket</Link>
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div
            ref={scrollerRef}
            className="flex flex-1 flex-col gap-5 overflow-y-auto p-5"
          >
            {messages.map((item) => (
              <div
                key={item.id}
                className={`flex gap-3 ${
                  item.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {item.role === "assistant" && (
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Bot className="size-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                    item.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "border border-border/70 bg-muted/40 text-foreground"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{item.content}</p>

                  {item.seriousIssue && (
                    <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-foreground">
                      <p className="text-xs font-semibold text-amber-800">
                        Human support recommended
                      </p>
                      <p className="mt-1 text-xs leading-5 text-amber-900/70">
                        This issue may need review by our support team.
                      </p>
                      <Button asChild size="sm" className="mt-3">
                        <Link href={ticketHref}>Raise support ticket</Link>
                      </Button>
                    </div>
                  )}
                </div>

                {item.role === "user" && (
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                    <User className="size-4" />
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Bot className="size-4" />
                </div>
                <div className="rounded-2xl border border-border/70 bg-muted/40 px-4 py-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" />
                    Thinking...
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-destructive/25 bg-destructive/10 p-4 text-sm text-destructive">
                {error}
              </div>
            )}
          </div>

          <div className="border-t border-border/60 bg-card p-4">
            <form onSubmit={sendMessage} className="flex gap-2">
              <Input
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder={aiChatEnabled ? "Ask about your order or product..." : "AI chat is disabled on this hosted demo"}
                disabled={!aiChatEnabled || loading}
                className="h-12 flex-1 rounded-xl"
              />
              <Button
                type="submit"
                size="icon"
                disabled={!aiChatEnabled || loading || !message.trim()}
                className="size-12 shrink-0 rounded-xl"
                aria-label="Send message"
              >
                <Send className="size-4" />
              </Button>
            </form>
            <p className="mt-3 text-center text-[11px] text-muted-foreground">
              {aiChatEnabled
                ? "AI responses use available product and order information."
                : "AI chat is disabled on this hosted demo. Order tracking and human support remain available."}
            </p>
          </div>
        </section>

        <aside className="flex flex-col gap-4">
          <div className="rounded-2xl border border-border/70 bg-card p-5">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ShieldCheck className="size-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Order context</h2>
                <p className="text-xs text-muted-foreground">Optional</p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-5 text-muted-foreground">
              Add order details so the assistant can answer about your specific
              delivery.
            </p>

            <div className="mt-4 flex flex-col gap-3">
              <Input
                value={orderNumber}
                onChange={(event) => setOrderNumber(event.target.value)}
                placeholder="Order number"
              />
              <Input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Registered phone"
                inputMode="numeric"
              />
            </div>

            <p className="mt-3 text-[11px] leading-4 text-muted-foreground">
              Example: MM000005 + your registered phone number.
            </p>
          </div>

          <div className="rounded-2xl border border-border/70 bg-card p-5">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Ticket className="size-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Need a human?</h2>
                <p className="text-xs text-muted-foreground">Serious issues</p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-5 text-muted-foreground">
              For damaged, missing or wrong products, delivery problems,
              returns, refunds or serious reactions, raise a support ticket.
            </p>

            <Button asChild className="mt-4 w-full">
              <Link href={ticketHref}>Raise support ticket</Link>
            </Button>
          </div>

          <div className="rounded-2xl border border-border/70 bg-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              I can help with
            </p>
            <div className="mt-4 flex flex-col gap-3">
              {[
                "Product usage",
                "Ingredients",
                "Product information",
                "Order status",
                "Delivery & tracking",
                "Common questions",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2 text-xs text-muted-foreground"
                >
                  <CheckCircle2 className="size-3.5 text-primary/70" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          {seriousIssue && (
            <p className="px-1 text-xs text-amber-800">
              A serious issue was detected in this chat — consider raising a
              ticket.
            </p>
          )}
        </aside>
      </div>
    </main>
  );
}
