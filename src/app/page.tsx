import { ArrowRight, Package, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-950">
              <Package className="h-5 w-5" />
            </div>

            <div>
              <h1 className="text-lg font-semibold">Man Matters</h1>
              <p className="text-xs text-slate-400">Customer Care</p>
            </div>
          </div>

          <Link
            href="/track"
            className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium transition hover:bg-white/10"
          >
            Track Order
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto flex min-h-[calc(100vh-81px)] max-w-7xl items-center px-6 py-20">
        <div className="grid w-full gap-16 lg:grid-cols-2 lg:items-center">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300">
              <Sparkles className="h-4 w-4" />
              Smarter post-purchase support
            </div>

            <h2 className="max-w-3xl text-5xl font-bold tracking-tight sm:text-6xl">
              Track your order.
              <br />
              Get help instantly.
            </h2>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-400">
              Track your Man Matters order, get product information, and get
              instant answers to common questions with our customer support
              assistant.
            </p>

            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link
                href="/track"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 font-semibold text-slate-950 transition hover:bg-slate-200"
              >
                Track My Order
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/support"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 px-6 py-3 font-semibold transition hover:bg-white/10"
              >
                Get Support
              </Link>
            </div>
          </div>

          {/* Feature Card */}
          <div className="relative">
            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl">
              <div className="rounded-2xl border border-white/10 bg-slate-900 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-400">Order</p>
                    <p className="mt-1 font-semibold">#MM102938</p>
                  </div>

                  <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
                    Out for Delivery
                  </span>
                </div>

                <div className="mt-8 space-y-6">
                  <TrackingStep
                    title="Order Placed"
                    description="22 Nov 2026"
                    completed
                  />

                  <TrackingStep
                    title="Packed"
                    description="23 Nov 2026"
                    completed
                  />

                  <TrackingStep
                    title="Shipped"
                    description="24 Nov 2026"
                    completed
                  />

                  <TrackingStep
                    title="Out for Delivery"
                    description="Expected today"
                    active
                  />

                  <TrackingStep title="Delivered" description="Pending" />
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
                  <ShieldCheck className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-sm font-medium">Need help?</p>
                  <p className="text-xs text-slate-400">
                    Ask our support assistant about your order or products.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function TrackingStep({
  title,
  description,
  completed = false,
  active = false,
}: {
  title: string;
  description: string;
  completed?: boolean;
  active?: boolean;
}) {
  return (
    <div className="flex gap-4">
      <div
        className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
          completed
            ? "border-emerald-400 bg-emerald-400"
            : active
              ? "border-blue-400 bg-blue-400"
              : "border-white/20"
        }`}
      >
        {(completed || active) && (
          <div className="h-1.5 w-1.5 rounded-full bg-slate-950" />
        )}
      </div>

      <div>
        <p
          className={`text-sm font-medium ${
            active ? "text-white" : "text-slate-300"
          }`}
        >
          {title}
        </p>

        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>
    </div>
  );
}