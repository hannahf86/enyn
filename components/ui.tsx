import { Icon } from "./icons";

/**
 * The page header every screen in the designs shares: an eyebrow, a
 * title, a line of explanation, and at most one primary action. One
 * component rather than eight copies — the portal this replaces grew
 * three versions of its invoice sheet before anyone noticed.
 */
export function PageHeader({
  eyebrow,
  title,
  lede,
  action,
}: {
  eyebrow: React.ReactNode;
  title: string;
  lede?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="flex items-start justify-between gap-6 pt-8 pb-6">
      <div>
        <div className="text-small uppercase tracking-wider text-muted">{eyebrow}</div>
        <h1 className="mt-2 text-display font-semibold">{title}</h1>
        {lede ? <p className="mt-2 text-subhead text-muted">{lede}</p> : null}
      </div>
      {action}
    </header>
  );
}

export function Card({
  title,
  action,
  children,
  className = "",
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-xl border border-border bg-surface p-7 ${className}`}
    >
      {title ? (
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <h2 className="text-subhead font-semibold">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function PrimaryButton({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="button"
      className="rounded-lg bg-action px-5 py-3 text-body font-semibold text-white transition-opacity hover:opacity-90"
    >
      {children}
    </button>
  );
}

/** A screen that exists in the nav but has nothing on it yet. */
export function NotBuiltYet({ what }: { what: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted">
      <Icon name="grid" className="mx-auto size-6 opacity-50" />
      <p className="mt-3 text-subhead">{what} isn’t built yet.</p>
    </div>
  );
}
