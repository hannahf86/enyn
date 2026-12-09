import { loadDashboard } from "@/lib/dashboard";
import { parseLayout, type CardId } from "@/lib/cards";
import { DashboardGrid } from "@/components/dashboard-grid";
import { ScheduleCard } from "@/components/dashboard/schedule";
import { ProjectsCard } from "@/components/dashboard/projects";
import { MoneyCard } from "@/components/dashboard/money";
import { PostsCard } from "@/components/dashboard/posts";
import { MessagesCard } from "@/components/dashboard/messages";
import { saveLayout } from "./actions";

export async function Dashboard({
  search,
}: { search: Promise<{ on?: string }> }) {
  const [{ on }, data] = await Promise.all([search, loadDashboard()]);

  // Rendered here and handed to the client grid as children, so dragging
  // stays a browser concern and none of this logic ships to the browser.
  const cards: Record<CardId, React.ReactNode> = {
    schedule: <ScheduleCard week={data.week} now={data.now} unplaced={data.unplaced} />,
    projects: <ProjectsCard projects={data.projects} />,
    money: <MoneyCard money={data.money} now={data.now} />,
    posts: <PostsCard posts={data.posts} platform={on ?? null} now={data.now} />,
    messages: <MessagesCard threads={data.threads} now={data.now} />,
  };

  return (
    <>
      {!data.viewer ? (
        <p className="mb-7 rounded-lg border border-border bg-subtle px-5 py-4 text-body text-muted">
          No database yet, so these are three made-up clients. Point{" "}
          <code className="text-link">.env.local</code> at a Supabase project, then run{" "}
          <code className="text-link">bootstrap_workspace()</code> and{" "}
          <code className="text-link">seed_demo()</code> for the same three, for real.
        </p>
      ) : null}
      <DashboardGrid
        order={parseLayout(data.viewer?.cardLayout)}
        cards={cards}
        save={saveLayout}
      />
    </>
  );
}

export function DashboardPending() {
  return (
    <div className="grid grid-cols-1 gap-7 lg:grid-cols-3">
      {[3, 2, 1, 2, 1].map((span, i) => (
        <div
          key={i}
          className={`h-56 animate-pulse rounded-xl border border-border bg-surface lg:col-span-${span}`}
        />
      ))}
    </div>
  );
}
