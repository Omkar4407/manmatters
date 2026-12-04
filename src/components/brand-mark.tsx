import Link from "next/link";

import { cn } from "@/lib/utils";

export function BrandMark({
  href = "/",
  className,
  tone = "default",
}: {
  href?: string;
  className?: string;
  tone?: "default" | "inverse";
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-2.5 font-heading text-lg font-semibold tracking-tight",
        tone === "inverse" ? "text-white" : "text-foreground",
        className
      )}
    >
      <span
        className={cn(
          "flex size-8 items-center justify-center rounded-lg text-xs font-bold tracking-wider transition-transform duration-300 group-hover:scale-105",
          tone === "inverse"
            ? "bg-white text-[oklch(0.28_0.05_200)]"
            : "bg-primary text-primary-foreground"
        )}
        aria-hidden
      >
        MM
      </span>
      <span>
        Man Matters
        <span
          className={cn(
            "mt-0.5 block text-[11px] font-sans font-medium tracking-wide",
            tone === "inverse" ? "text-white/55" : "text-muted-foreground"
          )}
        >
          Care & support
        </span>
      </span>
    </Link>
  );
}
