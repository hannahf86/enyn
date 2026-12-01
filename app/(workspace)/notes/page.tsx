import { Suspense } from "react";
import Link from "next/link";
import { Card, PageHeader, PrimaryButton } from "@/components/ui";
import { loadNotes, type Note } from "@/lib/notes";
import { dayLabel } from "@/lib/dates";
import { hours } from "@/lib/format";

const KINDS = [
  { key: "personal", label: "Personal", blurb: "Only you ever see these." },
  { key: "development", label: "Professional development", blurb: "What you are learning, and the hours behind it." },
  { key: "meeting", label: "Meetings", blurb: "What was agreed, and who owes what." },
] as const;

export default function Page({
  searchParams,
}: { searchParams: Promise<{ kind?: string }> }) {
  return (
    <>
      <PageHeader
        eyebrow="NOTES"
        title="Notes"
        lede="Thinking, learning, and what was agreed."
        action={<PrimaryButton>+ New note</PrimaryButton>}
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl border border-border bg-surface" />}>
        <Notebook search={searchParams} />
      </Suspense>
    </>
  );
}

async function Notebook({ search }: { search: Promise<{ kind?: string }> }) {
  const [{ kind = "personal" }, book] = await Promise.all([search, loadNotes()]);
  const active = KINDS.find((k) => k.key === kind) ?? KINDS[0];
  const notes = book.notes.filter((n) => n.kind === active.key);
  const now = new Date();

  return (
    <>
      {/* Three kinds, kept apart deliberately. They are read at
          different times and for different reasons: a meeting note is
          evidence, a development note is a plan, a personal note is a
          thought you are not ready to act on. */}
      <nav className="mb-6 flex gap-2 border-b border-border" aria-label="Kind of note">
        {KINDS.map((k) => (
          <Link
            key={k.key}
            href={`/notes?kind=${k.key}`}
            aria-current={k.key === active.key ? "page" : undefined}
            className={`-mb-px rounded-t-lg px-4 py-2.5 text-body ${
              k.key === active.key
                ? "border-b-2 border-action text-text"
                : "text-muted hover:text-text"
            }`}
          >
            {k.label}
          </Link>
        ))}
      </nav>

      <p className="mb-6 text-body text-muted">{active.blurb}</p>

      {active.key === "development" ? (
        <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {book.goals.length === 0 ? (
            <Card>
              <p className="py-4 text-body text-muted">
                No goal set. Work with no client and no deadline does not
                happen unless an hour is booked against it.
              </p>
            </Card>
          ) : (
            book.goals.map((g) => {
              const target = g.targetHours * 60;
              const pct = Math.min(100, (g.loggedMins / target) * 100);
              return (
                <Card key={g.id} title={g.title}>
                  {g.detail ? <p className="text-body text-muted">{g.detail}</p> : null}
                  <p className="mt-5 text-heading font-semibold">
                    {hours(g.loggedMins)} of {g.targetHours}h
                    <span className="ml-3 text-body font-normal text-muted">
                      {Math.round(pct)}%
                    </span>
                  </p>
                  <span className="mt-3 block h-2 overflow-hidden rounded-full bg-subtle">
                    <span className="block h-full rounded-full bg-action" style={{ width: `${pct}%` }} />
                  </span>
                  <p className="mt-3 text-body text-muted">
                    {g.next
                      ? `Next session ${dayLabel(new Date(g.next), now)}.`
                      : "Nothing booked. It will not happen by itself."}
                  </p>
                </Card>
              );
            })
          )}
        </div>
      ) : null}

      {notes.length === 0 ? (
        <Card>
          <p className="py-8 text-center text-body text-muted">
            {active.key === "meeting"
              ? "No meeting notes yet. They are written on a project."
              : "Nothing written down yet."}
          </p>
        </Card>
      ) : (
        <ul className="space-y-4">
          {notes.map((n) => (
            <li key={n.id}>
              <NoteCard note={n} now={now} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function NoteCard({ note, now }: { note: Note; now: Date }) {
  const when = note.metAt ?? note.updatedAt;

  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-subhead font-semibold">{note.title}</h2>
        <p className="text-body text-muted">
          {note.kind === "meeting"
            ? dayLabel(new Date(when), now)
            : `Edited ${dayLabel(new Date(when), now)}`}
        </p>
      </div>

      {note.project || note.client ? (
        <p className="mt-1 text-body text-muted">
          {note.project ? (
            <Link href={`/projects/${note.project.id}`} className="text-link">
              {note.project.name}
            </Link>
          ) : null}
          {note.project && note.client ? " · " : null}
          {note.client ? (
            <Link href={`/clients/${note.client.id}`} className="text-link">
              {note.client.name}
            </Link>
          ) : null}
        </p>
      ) : null}

      {note.body ? (
        <p className="mt-4 whitespace-pre-line text-body">{note.body}</p>
      ) : null}

      {note.decisions ? (
        <>
          <h3 className="mt-5 text-small uppercase tracking-wider text-muted">Decisions</h3>
          <p className="mt-2 whitespace-pre-line text-body">{note.decisions}</p>
        </>
      ) : null}

      {note.nextSteps ? (
        <>
          <h3 className="mt-5 text-small uppercase tracking-wider text-muted">Next steps</h3>
          <ul className="mt-2 space-y-1.5">
            {note.nextSteps.split("\n").filter(Boolean).map((line) => (
              <li key={line} className="flex items-start gap-3 text-body">
                <span className="mt-0.5 size-4 shrink-0 rounded border border-control" aria-hidden />
                {line}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </Card>
  );
}
