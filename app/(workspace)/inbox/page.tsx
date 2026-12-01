import { Suspense } from "react";
import Link from "next/link";
import { Card, PageHeader } from "@/components/ui";
import { ReplyBox } from "@/components/reply-box";
import { loadInbox, type Thread } from "@/lib/inbox";
import { dayLabel, clockTime } from "@/lib/dates";
import { markRead, reply } from "./actions";

export default function Page({
  searchParams,
}: { searchParams: Promise<{ thread?: string }> }) {
  return (
    <>
      <PageHeader
        eyebrow="CONVERSATIONS"
        title="Inbox"
        lede="Messages with your clients, kept with the work they are about."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl border border-border bg-surface" />}>
        <Threads search={searchParams} />
      </Suspense>
    </>
  );
}

async function Threads({ search }: { search: Promise<{ thread?: string }> }) {
  const [{ thread }, threads] = await Promise.all([search, loadInbox()]);
  const open = threads.find((t) => t.id === thread) ?? threads[0];
  const now = new Date();

  if (threads.length === 0) {
    return (
      <Card>
        <p className="py-10 text-center text-body text-muted">
          No conversations yet. A thread starts from a project.
        </p>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <ul className="space-y-3">
        {threads.map((t) => (
          <li key={t.id}>
            <Link
              href={`/inbox?thread=${t.id}`}
              aria-current={t.id === open?.id ? "true" : undefined}
              className={`block rounded-xl border p-5 transition-colors ${
                t.id === open?.id
                  ? "border-action bg-selected"
                  : "border-border bg-surface hover:border-control"
              }`}
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="truncate text-subhead font-semibold">{t.subject}</h2>
                {t.unread > 0 ? (
                  <span className="shrink-0 rounded-full bg-action px-2 py-0.5 text-small text-white">
                    {t.unread}
                    <span className="sr-only"> unread</span>
                  </span>
                ) : null}
              </div>
              <p className="mt-1 truncate text-body text-muted">
                {t.client.name}
                {t.project ? ` · ${t.project.name}` : ""}
              </p>
              <p className="mt-3 truncate text-body text-muted">
                {t.messages.at(-1)?.body}
              </p>
              <p className="mt-2 text-small text-muted">
                {dayLabel(new Date(t.lastAt), now)}
              </p>
            </Link>
          </li>
        ))}
      </ul>

      <div className="lg:col-span-2">
        {open ? <ThreadView thread={open} now={now} /> : null}
      </div>
    </div>
  );
}

function ThreadView({ thread, now }: { thread: Thread; now: Date }) {
  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-border pb-4">
        <h2 className="text-heading font-semibold">
          {thread.subject}
          {thread.unread > 0 ? (
            <form action={markRead} className="inline">
              <input type="hidden" name="conversation" value={thread.id} />
              <button
                type="submit"
                className="ml-3 rounded-md border border-border px-2.5 py-1 text-small font-normal text-muted hover:text-text"
              >
                Mark {thread.unread} as read
              </button>
            </form>
          ) : null}
        </h2>
        <p className="text-body text-muted">
          <Link href={`/clients/${thread.client.id}`} className="text-link">
            {thread.client.name}
          </Link>
          {thread.project ? (
            <>
              {" · "}
              <Link href={`/projects/${thread.project.id}`} className="text-link">
                {thread.project.name}
              </Link>
            </>
          ) : null}
        </p>
      </div>

      <ol className="mt-5 space-y-5">
        {thread.messages.map((m) => (
          <li
            key={m.id}
            className={`max-w-[42rem] rounded-xl px-4 py-3 ${
              m.author === "owner" ? "ml-auto bg-selected" : "bg-subtle"
            }`}
          >
            <p className="text-small text-muted">
              {/* Named, not just aligned. Which side said something is
                  not a thing to leave to which way the bubble leans. */}
              {m.author === "owner" ? "You" : (m.authorName ?? thread.client.name)}
              <span className="px-2">·</span>
              {dayLabel(new Date(m.at), now)} at {clockTime(new Date(m.at))}
            </p>
            <p className="mt-1.5 whitespace-pre-line text-body">{m.body}</p>
          </li>
        ))}
      </ol>

      <ReplyBox conversation={thread.id} action={reply} />
    </Card>
  );
}
