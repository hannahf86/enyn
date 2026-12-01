import { PageHeader, NotBuiltYet } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="PREFERENCES"
        title="Settings"
        lede="How Enyn works for you."
      />
      <NotBuiltYet what="Settings" />
    </>
  );
}
