// Studio panel
// Shared card wrapper for every dashboard widget: rounded surface + heading row
// with an optional action link on the right.
import Link from "next/link";
import type { ReactNode } from "react";

export function Panel({
  title,
  action,
  actionHref = "#",
  children,
  className = "",
}: {
  title: string;
  action?: string;
  actionHref?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-studio-border bg-studio-panel p-5 ${className}`}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-studio-fg">{title}</h2>
        {action ? (
          <Link
            href={actionHref}
            className="shrink-0 text-xs text-studio-muted transition-colors hover:text-studio-fg"
          >
            {action}
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}
