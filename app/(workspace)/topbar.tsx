"use client";

import { usePathname } from "next/navigation";
import { NAV } from "@/lib/nav";
import { Icon } from "@/components/icons";

export function TopBar() {
  const path = usePathname();
  const here = NAV.find((n) => path.startsWith(n.href));

  return (
    <div className="flex h-20 shrink-0 items-center gap-6 border-b border-border px-8">
      <p className="text-body text-muted">
        Workspace <span className="px-2">/</span> {here?.label ?? "Settings"}
      </p>
      <div className="ml-auto flex items-center gap-3 rounded-lg border border-border bg-subtle px-3 py-2.5 text-body text-muted">
        <Icon name="search" className="size-5" />
        <span>Search your workspace</span>
        <kbd className="ml-16 rounded border border-border px-1.5 py-0.5 text-small">
          ⌘K
        </kbd>
      </div>
    </div>
  );
}
