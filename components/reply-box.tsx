"use client";

import { useActionState, useState } from "react";
import type { Sent } from "@/app/(workspace)/inbox/actions";

/**
 * A reply box that does not lose what you typed.
 *
 * The textarea is controlled, which it would not need to be except for
 * one thing: React resets an uncontrolled form after a form action
 * finishes, whether or not the action worked. A failed send would empty
 * the box, which is the worst possible answer to "that did not send".
 * Holding the text in state means the only thing that clears it is a
 * success.
 */
export function ReplyBox({
  conversation, action,
}: {
  conversation: string;
  action: (prev: Sent | null, form: FormData) => Promise<Sent>;
}) {
  const [draft, setDraft] = useState("");
  const [state, dispatch, pending] = useActionState(
    async (prev: Sent | null, data: FormData) => {
      const result = await action(prev, data);
      if (result.ok) setDraft("");
      return result;
    },
    null,
  );

  return (
    <form action={dispatch} className="mt-6">
      <input type="hidden" name="conversation" value={conversation} />
      <label htmlFor={`reply-${conversation}`} className="sr-only">
        Your reply
      </label>
      <textarea
        id={`reply-${conversation}`}
        name="body"
        rows={3}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Write a reply…"
        className="w-full rounded-lg border border-border bg-subtle px-3 py-2.5 text-body text-text placeholder:text-muted focus:border-control"
      />
      <div className="mt-3 flex items-center gap-4">
        <button
          type="submit"
          disabled={pending || !draft.trim()}
          className="rounded-lg bg-action px-5 py-2.5 text-body font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Sending…" : "Send"}
        </button>
        {state ? (
          <p role="status" className={`text-body ${state.ok ? "text-positive" : "text-amber"}`}>
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
