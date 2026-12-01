import { Suspense } from "react";
import { PageHeader, NotBuiltYet, PrimaryButton } from "@/components/ui";
import { TodayDate } from "./date";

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
      <NotBuiltYet what="The dashboard" />
    </>
  );
}
