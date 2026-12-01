"use client";

import { useActionState } from "react";
import type { Saved } from "@/app/(workspace)/settings/actions";

/**
 * A form that says what happened.
 *
 * Every field below is validated again on the server — what is here is
 * for the person typing, not for the database.
 */
export function SettingsForm({
  action, children, submit = "Save changes",
}: {
  action: (prev: Saved | null, form: FormData) => Promise<Saved>;
  children: React.ReactNode;
  submit?: string;
}) {
  const [state, dispatch, pending] = useActionState(action, null);

  return (
    <form action={dispatch}>
      {children}
      <div className="mt-6 flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-action px-5 py-3 text-body font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Saving…" : submit}
        </button>
        {state ? (
          <p
            role="status"
            className={`text-body ${state.ok ? "text-positive" : "text-amber"}`}
          >
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}

export function Field({
  label, name, value, type = "text", hint, rows,
}: {
  label: string;
  name: string;
  value: string | number;
  type?: string;
  hint?: string;
  rows?: number;
}) {
  const id = `f-${name}`;
  const shared =
    "mt-2 w-full rounded-lg border border-border bg-subtle px-3 py-2.5 text-body text-text placeholder:text-muted focus:border-control";

  return (
    <p>
      <label htmlFor={id} className="text-body text-muted">{label}</label>
      {rows ? (
        <textarea id={id} name={name} rows={rows} defaultValue={String(value)} className={shared} />
      ) : (
        <input id={id} name={name} type={type} defaultValue={String(value)} className={shared} />
      )}
      {hint ? <span className="mt-1 block text-small text-muted">{hint}</span> : null}
    </p>
  );
}
