import { Suspense } from "react";
import { Sidebar } from "@/components/sidebar";
import { Identity, IdentityPending } from "./identity";
import { TopBar } from "./topbar";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar
        footer={
          <Suspense fallback={<IdentityPending />}>
            <Identity />
          </Suspense>
        }
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="flex-1 overflow-y-auto px-8 pb-16">{children}</main>
      </div>
    </div>
  );
}
