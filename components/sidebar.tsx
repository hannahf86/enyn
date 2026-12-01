"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/nav";
import { Icon } from "./icons";

/**
 * A client component for one reason: it needs to know which page you are
 * on. Everything else about it is static.
 */
export function Sidebar({ footer }: { footer: React.ReactNode }) {
  const path = usePathname();

  return (
    <nav
      aria-label="Workspace"
      className="flex w-56 shrink-0 flex-col border-r border-border bg-surface"
    >
      <div className="px-7 pt-7">
        <span className="text-display font-semibold tracking-tight">enyn</span>
        <p className="mt-2 text-small uppercase text-muted">
          Your independent studio
        </p>
      </div>

      <div className="mx-5 mt-6 border-t border-border" />

      <p className="mt-5 px-7 text-small uppercase tracking-wider text-muted">
        Workspace
      </p>

      <ul className="mt-3 space-y-1 px-4">
        {NAV.map((item) => {
          const here = path === item.href || path.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={here ? "page" : undefined}
                className={`flex items-center gap-4 rounded-lg px-3 py-2.5 text-subhead transition-colors ${
                  here
                    ? "bg-selected text-text"
                    : "text-muted hover:bg-subtle hover:text-text"
                }`}
              >
                <Icon name={item.icon} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto px-4 pt-6 pb-8">{footer}</div>
    </nav>
  );
}
