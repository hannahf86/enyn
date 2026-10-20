// Studio topbar
// Sticky header above the dashboard content: global search, notifications, and
// the primary "New project" action. On small screens it also holds the menu.
import { Search, Bell, Plus, Menu } from "lucide-react";

export function Topbar() {
  return (
    <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-studio-border bg-studio-bg/80 px-4 py-3 backdrop-blur lg:px-6">
      <button
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-studio-border text-studio-muted lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-4 w-4" />
      </button>

      <div className="relative flex-1 lg:max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-studio-muted" />
        <input
          type="search"
          placeholder="Search clients, projects, tasks, invoices…"
          className="h-9 w-full rounded-lg border border-studio-border bg-studio-panel pl-9 pr-3 text-sm text-studio-fg outline-none placeholder:text-studio-muted focus:border-studio-muted/60"
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button
          className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-studio-border text-studio-muted transition-colors hover:text-studio-fg"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-lime" />
        </button>
        <button className="flex h-9 items-center gap-1.5 rounded-lg bg-lime px-3 text-sm font-semibold text-studio-bg transition-opacity hover:opacity-90">
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">New project</span>
        </button>
      </div>
    </header>
  );
}
