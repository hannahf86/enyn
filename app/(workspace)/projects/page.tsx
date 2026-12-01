import { PageHeader, NotBuiltYet } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="PROJECT WORKSPACE"
        title="Projects"
        lede="Good work, all in one place."
      />
      <NotBuiltYet what="Projects" />
    </>
  );
}
