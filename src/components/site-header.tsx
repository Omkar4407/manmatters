import Link from "next/link";

import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const links = [
  { href: "/support", label: "AI support" },
  { href: "/support/ticket", label: "Track ticket" },
  { href: "/support/ticket/new", label: "Raise ticket" },
];

export function SiteHeader({
  className,
  tone = "default",
}: {
  className?: string;
  tone?: "default" | "inverse";
}) {
  return (
    <header
      className={cn(
        "relative z-20 border-b",
        tone === "inverse"
          ? "border-white/10 bg-transparent"
          : "border-border/60 bg-background/75 backdrop-blur-md",
        className
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <BrandMark tone={tone} />

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                tone === "inverse"
                  ? "text-white/70 hover:bg-white/10 hover:text-white"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <Button
          asChild
          size="sm"
          className={cn(
            tone === "inverse" &&
              "bg-white text-[oklch(0.22_0.03_230)] hover:bg-white/90"
          )}
        >
          <Link href="/track">Track order</Link>
        </Button>
      </div>
    </header>
  );
}
