import {
  ArrowRight,
  Bot,
  Headphones,
  PackageSearch,
  ShieldCheck,
  Truck,
} from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link
            href="/"
            className="text-xl font-bold tracking-tight"
          >
            Man Matters
          </Link>

          <Link
            href="/track"
            className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-slate-200"
          >
            Track Order
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-6 py-24 lg:py-32">
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300">
              <ShieldCheck className="h-4 w-4" />
              Post-purchase support
            </div>

            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
              Your order.
              <br />
              Your support.
              <br />
              <span className="text-slate-400">
                All in one place.
              </span>
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-400">
              Track your Man Matters order, get answers about your
              products, and raise a support request whenever you need
              help.
            </p>

            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/track"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 font-semibold text-slate-950 transition hover:bg-slate-200"
              >
                Track Your Order
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/support/ticket"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 px-6 py-3 font-semibold text-white transition hover:bg-white/5"
              >
                Track Support Ticket
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-white/10 bg-slate-900/50">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="mb-12">
            <p className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Customer care
            </p>

            <h2 className="mt-3 text-3xl font-bold">
              Everything you need after your purchase
            </h2>

            <p className="mt-3 max-w-2xl text-slate-400">
              From delivery updates to product questions and serious
              issues, get the help you need without the hassle.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              icon={<PackageSearch className="h-5 w-5" />}
              title="Track Orders"
              description="Check your order status, delivery timeline, courier and tracking details."
            />

<Link href="/support">
  <FeatureCard
    icon={<Bot className="h-5 w-5" />}
    title="AI Support"
    description="Get quick answers about products, usage, ingredients and common questions."
  />
</Link>

            <FeatureCard
              icon={<Headphones className="h-5 w-5" />}
              title="Raise a Ticket"
              description="Report damaged, missing, incorrect or delayed orders directly to support."
            />

            <FeatureCard
              icon={<Truck className="h-5 w-5" />}
              title="Delivery Updates"
              description="Follow your order from processing all the way to delivery."
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                Simple process
              </p>

              <h2 className="mt-3 text-3xl font-bold">
                Need help? Start here.
              </h2>

              <p className="mt-4 leading-7 text-slate-400">
                Enter your order details to securely access your
                post-purchase information. From there, you can track
                your order, understand your products, or contact
                support.
              </p>

              <Link
                href="/track"
                className="mt-8 inline-flex items-center gap-2 font-semibold text-white hover:text-slate-300"
              >
                Get started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid gap-4">
              <Step
                number="01"
                title="Find your order"
                description="Enter your order number and registered phone number."
              />

              <Step
                number="02"
                title="Check your details"
                description="View your order, products, payment and delivery information."
              />

              <Step
                number="03"
                title="Get support"
                description="Ask a question or raise a support ticket if something went wrong."
              />
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Man Matters Support
          </p>

          <div className="flex gap-5">
            <Link
              href="/track"
              className="transition hover:text-white"
            >
              Track Order
            </Link>

            <Link
              href="/support/ticket"
              className="transition hover:text-white"
            >
              Track Ticket
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
<div className="h-full rounded-xl border border-white/10 bg-slate-950 p-6 transition hover:-translate-y-1 hover:border-white/20 hover:bg-slate-900">      <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-lg bg-white/10">
        {icon}
      </div>

      <h3 className="font-semibold">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-slate-400">
        {description}
      </p>
    </div>
  );
}

function Step({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-5 rounded-xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-slate-950">
        {number}
      </div>

      <div>
        <h3 className="font-semibold">
          {title}
        </h3>

        <p className="mt-1 text-sm leading-6 text-slate-400">
          {description}
        </p>
      </div>
    </div>
  );
}