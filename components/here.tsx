"use client";

import { usePathname } from "next/navigation";
import { NAV } from "@/lib/nav";
import { NavItems } from "./sidebar";
import { Icon } from "./icons";

/** The nav, once the browser has told us where we are. */
export function ActiveNav({ slots }: { slots?: Record<string, React.ReactNode> }) {
  return <NavItems active={usePathname()} slots={slots} />;
}

export function Breadcrumb() {
  const path = usePathname();
  const here = NAV.find((n) => path.startsWith(n.href));
  return <BreadcrumbText label={here?.label ?? "Settings"} />;
}

export function BreadcrumbText({ label }: { label: string | null }) {
  return (
    <p className="text-body text-muted">
      Workspace
      {label ? (
        <>
          <span className="px-2">/</span>
          {label}
        </>
      ) : null}
    </p>
  );
}

export function SearchBox() {
  return (
    <div className="ml-auto flex items-center gap-3 rounded-lg border border-border bg-subtle px-3 py-2.5 text-body text-muted">
      <Icon name="search" className="size-5" />
      <span>Search your workspace</span>
      <kbd className="ml-16 rounded border border-border px-1.5 py-0.5 text-small">⌘K</kbd>
    </div>
  );
}
