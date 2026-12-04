import { ArrowRight, Headphones, PackageSearch, Sparkles } from "lucide-react";
import Link from "next/link";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-atmosphere">
      <SiteHeader />

      {/* Hero — brand first, one job */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
        >
          <div className="animate-soft-pulse absolute -left-24 top-10 size-[28rem] rounded-full bg-primary/15 blur-3xl" />
          <div className="absolute right-[-10%] top-0 h-full w-[55%] bg-[radial-gradient(ellipse_at_center,oklch(0.75_0.08_195_/_0.22),transparent_70%)]" />
          <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
        </div>

        <div className="relative mx-auto grid min-h-[calc(100svh-4.5rem)] max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-16">
          <div className="max-w-xl">
            <p className="animate-fade-up font-heading text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Man Matters
            </p>

            <h1 className="animate-fade-up-delay-1 mt-4 font-heading text-xl font-medium tracking-tight text-foreground/90 sm:text-2xl lg:text-[1.75rem]">
              Post-purchase care, without the runaround.
            </h1>

            <p className="animate-fade-up-delay-2 mt-3 max-w-md text-base leading-7 text-muted-foreground">
              Track deliveries, get product answers, and raise a ticket when
              something needs a human.
            </p>

            <div className="animate-fade-up-delay-3 mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button asChild size="lg" className="h-11 px-5">
                <Link href="/track">
                  Track your order
                  <ArrowRight className="size-4" />
                </Link>
              </Button>

              <Button asChild variant="outline" size="lg" className="h-11 px-5">
                <Link href="/support">Talk to support</Link>
              </Button>
            </div>
          </div>

          <div
            aria-hidden
            className="relative mx-auto hidden aspect-[4/5] w-full max-w-md sm:block lg:max-w-none"
          >
            <div className="absolute inset-0 rounded-[2rem] bg-atmosphere-deep shadow-[0_40px_80px_-40px_oklch(0.35_0.06_220_/_0.55)]" />
            <div className="absolute inset-6 overflow-hidden rounded-[1.5rem] border border-white/10">
              <div className="absolute inset-0 bg-[linear-gradient(160deg,oklch(0.55_0.1_190_/_0.35),transparent_45%),radial-gradient(circle_at_70%_80%,oklch(0.7_0.08_175_/_0.35),transparent_40%)]" />
              <div className="absolute inset-x-8 bottom-8 top-1/3 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
                <p className="font-heading text-sm font-medium tracking-wide text-white/50">
                  Order status
                </p>
                <p className="mt-3 font-heading text-3xl font-semibold text-white">
                  Out for delivery
                </p>
                <p className="mt-2 text-sm text-white/60">
                  Expected today · Courier on the way
                </p>
                <div className="mt-8 flex gap-2">
                  <span className="h-1.5 flex-1 rounded-full bg-primary" />
                  <span className="h-1.5 flex-1 rounded-full bg-primary" />
                  <span className="h-1.5 flex-1 rounded-full bg-primary" />
                  <span className="h-1.5 flex-1 rounded-full bg-white/20" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Care paths */}
      <section className="border-t border-border/60 bg-background/80">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              Everything after checkout
            </h2>
            <p className="mt-3 text-muted-foreground leading-7">
              Three clear paths — pick the one that matches what you need right
              now.
            </p>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            <CarePath
              href="/track"
              icon={<PackageSearch className="size-5" />}
              title="Track order"
              description="Status, courier, tracking number, and delivery timeline for your purchase."
            />
            <CarePath
              href="/support"
              icon={<Sparkles className="size-5" />}
              title="Ask AI support"
              description="Quick answers on usage, ingredients, products, and common questions."
            />
            <CarePath
              href="/support/ticket/new"
              icon={<Headphones className="size-5" />}
              title="Raise a ticket"
              description="Damaged, missing, delayed, or wrong items — escalate to a human."
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
            <div>
              <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
                Three steps to clarity
              </h2>
              <p className="mt-3 max-w-md leading-7 text-muted-foreground">
                Start with your order details. From there you can follow the
                shipment or get help.
              </p>
            </div>

            <ol className="grid gap-6 sm:grid-cols-3">
              <Step
                number="01"
                title="Find your order"
                description="Enter order number or registered phone."
              />
              <Step
                number="02"
                title="See the details"
                description="Products, payment, and delivery progress."
              />
              <Step
                number="03"
                title="Get support"
                description="Ask AI or raise a ticket if needed."
              />
            </ol>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}

function CarePath({
  href,
  icon,
  title,
  description,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="group block border-t border-border pt-6 transition-colors hover:border-primary"
    >
      <div className="mb-5 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:-translate-y-0.5">
        {icon}
      </div>
      <h3 className="font-heading text-xl font-semibold tracking-tight">
        {title}
      </h3>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {description}
      </p>
      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
        Continue
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
      </span>
    </Link>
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
    <li className="relative">
      <p className="font-heading text-4xl font-semibold text-primary/25">
        {number}
      </p>
      <h3 className="mt-2 font-heading text-lg font-semibold tracking-tight">
        {title}
      </h3>
      <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
        {description}
      </p>
    </li>
  );
}
