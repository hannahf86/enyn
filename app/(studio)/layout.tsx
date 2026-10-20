// Studio layout
// Auth-gated shell for the dashboard area: sidebar + topbar + content. Always
// dark, Maven Pro. Redirects to /login when there is no session (the proxy
// also guards these routes).
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/studio/sidebar";
import { Topbar } from "@/components/studio/topbar";

// cacheComponents is on. This shell blocks on the signed-in user to gate the
// route: `instant = false` allows the blocking render, and `connection()` marks
// it request-time before the Supabase auth call (which reads Date.now()).
export const instant = false;

export default async function StudioLayout({ children }: { children: ReactNode }) {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <div className="flex min-h-screen bg-studio-bg font-maven text-studio-fg">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 px-4 py-6 lg:px-6">{children}</main>
      </div>
    </div>
  );
}
