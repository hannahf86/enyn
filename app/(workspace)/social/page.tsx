import { PageHeader, NotBuiltYet } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="PLANNING"
        title="Social media plan"
        lede="What is going out, and when."
      />
      <NotBuiltYet what="Social media plan" />
    </>
  );
}
