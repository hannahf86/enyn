import { PageHeader, NotBuiltYet } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="THIS WEEK"
        title="Calendar"
        lede="Your week, as you planned it."
      />
      <NotBuiltYet what="Calendar" />
    </>
  );
}
