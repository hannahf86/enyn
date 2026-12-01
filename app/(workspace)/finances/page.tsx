import { PageHeader, NotBuiltYet } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="THIS MONTH"
        title="Finances"
        lede="A clear view of your business."
      />
      <NotBuiltYet what="Finances" />
    </>
  );
}
