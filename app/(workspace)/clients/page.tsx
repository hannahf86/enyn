import { PageHeader, NotBuiltYet } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="YOUR PEOPLE"
        title="Clients"
        lede="Everyone you work with."
      />
      <NotBuiltYet what="Clients" />
    </>
  );
}
