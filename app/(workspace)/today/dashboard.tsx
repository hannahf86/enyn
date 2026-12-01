import { loadToday } from "@/lib/today";
import { parseLayout, type CardId } from "@/lib/cards";
import { DashboardGrid } from "@/components/dashboard-grid";
import {
  DueCard, DayCard, FocusCard, MoneyCard,
  OwedCard, ProjectsCard, SocialCard, WaitingCard,
} from "@/components/cards";
import { saveLayout } from "./actions";

export async function Dashboard() {
  const data = await loadToday();
  const order = parseLayout(data.viewer?.cardLayout);

  // Rendered on the server and handed to the client grid as children, so
  // dragging stays a browser concern and the contents never leave the
  // server. The grid knows nothing about tasks, invoices or money.
  const cards: Record<CardId, React.ReactNode> = {
    focus: <FocusCard data={data} />,
    due: <DueCard data={data} />,
    day: <DayCard data={data} />,
    waiting: <WaitingCard data={data} />,
    owed: <OwedCard data={data} />,
    projects: <ProjectsCard data={data} />,
    social: <SocialCard data={data} />,
    money: <MoneyCard data={data} />,
  };

  return (
    <>
      {!data.viewer ? (
        <p className="mb-6 rounded-lg border border-border bg-subtle px-5 py-4 text-body text-muted">
          No database yet, so these are three made-up clients. Point{" "}
          <code className="text-link">.env.local</code> at a Supabase project, then run{" "}
          <code className="text-link">bootstrap_workspace()</code> and{" "}
          <code className="text-link">seed_demo()</code> for the same three, for real.
        </p>
      ) : null}
      <DashboardGrid order={order} cards={cards} save={saveLayout} />
    </>
  );
}

export function DashboardPending() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {[3, 2, 1, 2, 1, 2].map((span, i) => (
        <div
          key={i}
          className={`h-44 animate-pulse rounded-xl border border-border bg-surface lg:col-span-${span}`}
        />
      ))}
    </div>
  );
}
