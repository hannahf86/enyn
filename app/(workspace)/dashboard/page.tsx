import { Suspense } from "react";
import { PrimaryButton } from "@/components/ui";
import { Greeting, GreetingPending } from "./greeting";
import { Dashboard, DashboardPending } from "./dashboard";

export default function Page({
  searchParams,
}: { searchParams: Promise<{ on?: string }> }) {
  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-6 pt-10 pb-9">
        <Suspense fallback={<GreetingPending />}>
          <Greeting />
        </Suspense>
        <PrimaryButton>+ Plan your day</PrimaryButton>
      </header>

      <Suspense fallback={<DashboardPending />}>
        <Dashboard search={searchParams} />
      </Suspense>
    </>
  );
}
