// Studio overview page
// The signed-in home. Composes the dashboard widgets over the auth-gated shell.
// All widgets currently read placeholder data from lib/studio/data.ts.
import { SlidersHorizontal } from "lucide-react";
import { MetricCards } from "@/components/studio/metric-cards";
import { WorkDue } from "@/components/studio/work-due";
import { MakeSpace } from "@/components/studio/make-space";
import { BuildPipeline } from "@/components/studio/build-pipeline";
import { Money } from "@/components/studio/money";
import { OverToYou } from "@/components/studio/over-to-you";
import { ClientNotes } from "@/components/studio/client-notes";
import { TimeTracking } from "@/components/studio/time-tracking";

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-semibold leading-none tracking-[-0.8px] text-studio-fg">
            Studio overview
          </h1>
          <p className="mt-2 text-sm text-studio-muted">
            Your work, your clients, your next move.
          </p>
        </div>
        <button className="flex h-9 shrink-0 items-center gap-2 rounded-lg border border-studio-border px-3 text-sm text-studio-muted transition-colors hover:text-studio-fg">
          <SlidersHorizontal className="h-4 w-4" />
          <span className="hidden sm:inline">Customise overview</span>
        </button>
      </div>

      <MetricCards />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <WorkDue />
          <BuildPipeline />
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            <OverToYou />
            <ClientNotes />
            <TimeTracking />
          </div>
        </div>
        <div className="space-y-6">
          <MakeSpace />
          <Money />
        </div>
      </div>
    </div>
  );
}
