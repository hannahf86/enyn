import { Suspense } from "react";
import { PageHeader, PrimaryButton } from "@/components/ui";
import { TodayDate } from "./date";
import { Dashboard, DashboardPending } from "./dashboard";

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow={
          <Suspense fallback={<span className="opacity-0">Loading</span>}>
            <TodayDate />
          </Suspense>
        }
        title="A clear day starts here."
        lede="A little structure. More room to create."
        action={<PrimaryButton>+ Plan your day</PrimaryButton>}
      />
      {/* Everything below reads the session, so it streams in behind a
          boundary while the header above is already on screen. */}
      <Suspense fallback={<DashboardPending />}>
        <Dashboard />
      </Suspense>
    </>
  );
}
