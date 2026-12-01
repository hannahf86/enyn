import { PageHeader, NotBuiltYet } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="NOTES"
        title="Notes"
        lede="Thinking, learning, and what was agreed."
      />
      <NotBuiltYet what="Notes" />
    </>
  );
}
