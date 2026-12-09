import { Suspense } from "react";
import { Sidebar, NavItems } from "@/components/sidebar";
import { ActiveNav, Breadcrumb, BreadcrumbText, SearchBox } from "@/components/here";
import { Identity, IdentityPending } from "./identity";
import { Unread } from "./unread";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar
        // Which item is highlighted depends on the URL, which is request
        // data; the nav itself is not. So the same component renders in
        // the shell with nothing highlighted, and again with.
        nav={
          <Suspense fallback={<NavItems active={null} />}>
            <ActiveNav
              slots={{
                "/inbox": (
                  <Suspense fallback={null}>
                    <Unread />
                  </Suspense>
                ),
              }}
            />
          </Suspense>
        }
        footer={
          <Suspense fallback={<IdentityPending />}>
            <Identity />
          </Suspense>
        }
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-20 shrink-0 items-center gap-6 border-b border-border px-8">
          <Suspense fallback={<BreadcrumbText label={null} />}>
            <Breadcrumb />
          </Suspense>
          <SearchBox />
        </div>
        <main className="flex-1 overflow-y-auto px-10 pb-20">{children}</main>
      </div>
    </div>
  );
}
