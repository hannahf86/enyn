import { PageHeader, NotBuiltYet } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="CONVERSATIONS"
        title="Inbox"
        lede="Messages with your clients."
      />
      <NotBuiltYet what="Inbox" />
    </>
  );
}
