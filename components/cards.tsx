import { Card } from "./ui";
import { Icon } from "./icons";
import { money, hours } from "@/lib/format";
import { clockTime, dayLabel } from "@/lib/dates";
import type { TodayData } from "@/lib/today";

/** Nothing to show is a normal state, not a broken one. */
function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-body text-muted">{children}</p>;
}

function Row({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-4 border-b border-border py-3.5 last:border-0">
      {children}
    </li>
  );
}

function Chip({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "amber" | "pink" }) {
  const tones = {
    plain: "bg-subtle text-muted",
    amber: "bg-amber-surface text-amber",
    pink: "bg-subtle text-pink",
  };
  return (
    <span className={`shrink-0 rounded-md px-2.5 py-1 text-small ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function FocusCard({ data }: { data: TodayData }) {
  const plannedToday = data.blocks.reduce(
    (n, b) => n + (Date.parse(b.to) - Date.parse(b.from)) / 60000, 0,
  );
  const calls = data.blocks.filter((b) => b.kind === "call").length;

  return (
    <Card>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <h2 className="text-subhead font-semibold">
          {data.due.length === 0 ? "Nothing is due today." : "You have room to focus."}
        </h2>
        <p className="text-body text-muted">
          {data.due.length} due this week
          <span className="px-2">·</span>
          {calls} {calls === 1 ? "call" : "calls"} today
          <span className="px-2">·</span>
          {hours(plannedToday)} planned
          {data.waiting.length > 0 ? (
            <>
              <span className="px-2">·</span>
              {data.waiting.length} waiting on someone else
            </>
          ) : null}
        </p>
      </div>
    </Card>
  );
}

export function DueCard({ data }: { data: TodayData }) {
  return (
    <Card title="Work due this week" action={<a href="/projects" className="text-body text-link">View all →</a>}>
      {data.due.length === 0 ? (
        <Empty>Nothing due before Monday. Enjoy it.</Empty>
      ) : (
        <ul>
          {data.due.map((t) => (
            <Row key={t.id}>
              <span className="size-5 shrink-0 rounded border border-control" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-subhead">{t.title}</span>
                {t.project ? <span className="block text-body text-muted">{t.project}</span> : null}
              </span>
              {t.due ? (
                <Chip>{dayLabel(new Date(`${t.due}T12:00:00Z`), data.now)}</Chip>
              ) : null}
            </Row>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function DayCard({ data }: { data: TodayData }) {
  const tone: Record<string, string> = {
    client: "bg-link", development: "bg-action", call: "bg-amber", admin: "bg-control",
  };
  return (
    <Card title="Your day" action={<a href="/calendar" className="text-body text-link">Calendar →</a>}>
      {data.blocks.length === 0 ? (
        <Empty>No blocks today.</Empty>
      ) : (
        <ul className="space-y-4">
          {data.blocks.map((b) => (
            <li key={b.id} className="flex gap-4">
              <span className={`mt-1 w-[3px] shrink-0 rounded-full ${tone[b.kind] ?? "bg-control"}`} aria-hidden />
              <span className="min-w-0">
                <span className="block text-body text-muted">
                  {clockTime(new Date(b.from))}–{clockTime(new Date(b.to))}
                </span>
                <span className="block truncate text-subhead">{b.title}</span>
                <span className="block truncate text-body text-muted">
                  {/* The kind is spelled out, not left to the colour. In
                      the light theme two of these are neighbours. */}
                  {b.project ? `${b.project} · ` : ""}{b.kind}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function WaitingCard({ data }: { data: TodayData }) {
  return (
    <Card title="Waiting on someone else">
      {data.waiting.length === 0 ? (
        <Empty>Nothing is stuck. Rare and good.</Empty>
      ) : (
        <ul>
          {data.waiting.map((t) => (
            <Row key={t.id}>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-subhead">{t.title}</span>
                {t.project ? <span className="block text-body text-muted">{t.project}</span> : null}
              </span>
              <Chip tone={t.days >= 7 ? "amber" : "plain"}>
                {t.days === 0 ? "since today" : `${t.days} ${t.days === 1 ? "day" : "days"}`}
              </Chip>
            </Row>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function OwedCard({ data }: { data: TodayData }) {
  const total = data.owed.reduce((n, i) => n + i.amount, 0);
  return (
    <Card title="You are owed" action={<a href="/finances" className="text-body text-link">Finances →</a>}>
      {data.owed.length === 0 ? (
        <Empty>Nothing overdue.</Empty>
      ) : (
        <>
          <p className="text-display font-semibold text-amber">{money(total, data.money.currency)}</p>
          <p className="mt-1 text-body text-muted">
            across {data.owed.length} {data.owed.length === 1 ? "invoice" : "invoices"}
          </p>
          <ul className="mt-4">
            {data.owed.slice(0, 3).map((i) => (
              <Row key={i.id}>
                <span className="min-w-0 flex-1 truncate text-body">{i.client}</span>
                <span className="text-body">{money(i.amount, data.money.currency)}</span>
                <Chip tone="amber">{i.days}d late</Chip>
              </Row>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

export function ProjectsCard({ data }: { data: TodayData }) {
  return (
    <Card title="Active projects" action={<a href="/projects" className="text-body text-link">All projects →</a>}>
      {data.projects.length === 0 ? (
        <Empty>No active projects yet.</Empty>
      ) : (
        <ul>
          {data.projects.map((p) => {
            const pct = p.planned ? Math.min(100, (p.logged / p.planned) * 100) : 0;
            return (
              <li key={p.id} className="border-b border-border py-4 last:border-0">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="truncate text-subhead">{p.name}</span>
                  <span className="shrink-0 text-body text-muted">{p.stage ?? "—"}</span>
                </div>
                <div className="mt-3 flex items-center gap-4">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-subtle">
                    <span className="block h-full rounded-full bg-link" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="shrink-0 text-body text-muted">
                    {p.planned
                      ? `${hours(p.logged)} of ${hours(p.planned)} this week`
                      : "no time blocked"}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

export function SocialCard({ data }: { data: TodayData }) {
  return (
    <Card title="Going out this week" action={<a href="/social" className="text-body text-link">Plan →</a>}>
      {data.posts.length === 0 ? (
        <Empty>Nothing planned. A gap, if you want one.</Empty>
      ) : (
        <ul>
          {data.posts.map((p) => (
            <Row key={p.id}>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-subhead">{p.title}</span>
                <span className="block text-body text-muted">
                  {p.platform}
                  {p.when ? ` · ${dayLabel(new Date(p.when), data.now)}` : ""}
                </span>
              </span>
              <Chip tone={p.status === "draft" ? "plain" : "pink"}>{p.status}</Chip>
            </Row>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function MoneyCard({ data }: { data: TodayData }) {
  const { income, outgoings, currency } = data.money;
  return (
    <Card title="Finances" action={<a href="/finances" className="text-body text-link">View →</a>}>
      <dl className="grid grid-cols-3 gap-4">
        {[
          ["Income", money(income, currency), "text-text"],
          ["Outgoings", money(outgoings, currency), "text-text"],
          ["Net", money(income - outgoings, currency), "text-link"],
        ].map(([label, value, tone]) => (
          <div key={label}>
            <dt className="text-body text-muted">{label}</dt>
            <dd className={`mt-1 text-heading font-semibold ${tone}`}>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-small text-muted">This month, so far.</p>
    </Card>
  );
}

export function MissingCard() {
  return (
    <Card>
      <Icon name="grid" className="size-5 text-muted" />
    </Card>
  );
}
