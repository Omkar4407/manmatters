import Link from "next/link";

import { BrandMark } from "@/components/brand-mark";
import { cn } from "@/lib/utils";

export function SiteFooter({
  className,
  tone = "default",
}: {
  className?: string;
  tone?: "default" | "inverse";
}) {
  return (
    <footer
      className={cn(
        "border-t",
        tone === "inverse"
          ? "border-white/10 text-white/60"
          : "border-border/70 text-muted-foreground",
        className
      )}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <BrandMark tone={tone} />

        <div className="flex flex-wrap gap-5 text-sm">
          <Link
            href="/track"
            className={cn(
              "transition-colors",
              tone === "inverse" ? "hover:text-white" : "hover:text-foreground"
            )}
          >
            Track order
          </Link>
          <Link
            href="/support"
            className={cn(
              "transition-colors",
              tone === "inverse" ? "hover:text-white" : "hover:text-foreground"
            )}
          >
            AI support
          </Link>
          <Link
            href="/support/ticket"
            className={cn(
              "transition-colors",
              tone === "inverse" ? "hover:text-white" : "hover:text-foreground"
            )}
          >
            Track ticket
          </Link>
          <Link
            href="/support/ticket/new"
            className={cn(
              "transition-colors",
              tone === "inverse" ? "hover:text-white" : "hover:text-foreground"
            )}
          >
            Raise ticket
          </Link>
        </div>

        <p className="text-sm">© Man Matters</p>
      </div>
    </footer>
  );
}
