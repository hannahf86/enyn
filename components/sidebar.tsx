import { NAV } from "@/lib/nav";
import { Icon } from "./icons";
import Link from "next/link";

/**
 * The nav, drawn once.
 *
 * `active` is a plain prop rather than a hook, so the same markup serves
 * both the client component that knows the current path and the fallback
 * that renders before it does. usePathname is URL data: on a dynamic
 * route it cannot be part of the prerendered shell, so it has to sit
 * behind a boundary — and a boundary needs a fallback that is this nav,
 * not an approximation of it.
 */
export function NavItems({
  active, slots,
}: {
  active: string | null;
  /** Server-rendered extras, keyed by href — the inbox's unread count. */
  slots?: Record<string, React.ReactNode>;
}) {
  return (
    <ul className="mt-3 space-y-1 px-4">
      {NAV.map((item) => {
        const here =
          active === item.href || (active?.startsWith(`${item.href}/`) ?? false);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={here ? "page" : undefined}
              className={`flex items-center gap-4 rounded-lg px-3 py-2.5 text-subhead transition-colors ${
                here ? "bg-selected text-text" : "text-muted hover:bg-subtle hover:text-text"
              }`}
            >
              <Icon name={item.icon} />
              {item.label}
              {slots?.[item.href] ? (
                <span className="ml-auto">{slots[item.href]}</span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function Sidebar({
  nav, footer,
}: { nav: React.ReactNode; footer: React.ReactNode }) {
  return (
    <nav
      aria-label="Workspace"
      className="flex w-56 shrink-0 flex-col border-r border-border bg-surface"
    >
      <div className="px-7 pt-7">
        <span className="text-display font-semibold tracking-tight">enyn</span>
        <p className="mt-2 text-small uppercase text-muted">Your independent studio</p>
      </div>
      <div className="mx-5 mt-6 border-t border-border" />
      <p className="mt-5 px-7 text-small uppercase tracking-wider text-muted">Workspace</p>
      {nav}
      <div className="mt-auto px-4 pt-6 pb-8">{footer}</div>
    </nav>
  );
}
