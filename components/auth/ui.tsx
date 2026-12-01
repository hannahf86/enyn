// The pieces every auth form is made of.
//
// Carried over from the earlier build, restyled: the originals were
// written in raw zinc/black Tailwind classes, and in this codebase
// colour comes from tokens so that both themes work.
import type { AuthState } from "@/app/auth/actions";

export function AuthShell({
  title, subtitle, footer, children,
}: {
  title: string;
  subtitle: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">
        <p className="text-display font-semibold tracking-tight">enyn</p>
        <p className="mt-1 text-small uppercase text-muted">Your independent studio</p>

        <div className="mt-8 rounded-xl border border-border bg-surface p-7">
          <h1 className="text-heading font-semibold">{title}</h1>
          <p className="mt-1 text-body text-muted">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>

        {footer ? <p className="mt-5 text-body text-muted">{footer}</p> : null}
      </div>
    </main>
  );
}

export function Field({
  label, name, type = "text", autoComplete, required, hint,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  hint?: string;
}) {
  const id = `auth-${name}`;
  return (
    <p>
      <label htmlFor={id} className="text-body text-muted">{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={required}
        className="mt-2 w-full rounded-lg border border-border bg-subtle px-3 py-2.5 text-body text-text focus:border-control"
      />
      {hint ? <span className="mt-1 block text-small text-muted">{hint}</span> : null}
    </p>
  );
}

export function FormMessage({ state }: { state: AuthState | null }) {
  if (!state?.error && !state?.success) return null;
  return (
    <p
      role="status"
      className={`text-body ${state.error ? "text-amber" : "text-positive"}`}
    >
      {state.error ?? state.success}
    </p>
  );
}

export function SubmitButton({
  pending, children,
}: { pending: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-action px-5 py-3 text-body font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
    >
      {pending ? "One moment…" : children}
    </button>
  );
}
