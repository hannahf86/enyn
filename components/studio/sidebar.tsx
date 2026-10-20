// Studio sidebar
// Left navigation for the dashboard: workspace switcher, grouped nav links, and
// a footer with settings/help and the signed-in user. Active state is static
// for now (Overview); wire to the pathname once more routes exist.
import Link from "next/link";
import {
  LayoutDashboard,
  CalendarCheck,
  Briefcase,
  FolderKanban,
  BadgeCheck,
  ReceiptText,
  Clock,
  FileText,
  PanelsTopLeft,
  Archive,
  Settings,
  LifeBuoy,
  ChevronsUpDown,
  type LucideIcon,
} from "lucide-react";

type NavItem = { label: string; href: string; icon: LucideIcon; active?: boolean };

const workspace: NavItem[] = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard, active: true },
  { label: "My tasks planner", href: "#", icon: CalendarCheck },
  { label: "My work", href: "#", icon: Briefcase },
  { label: "Projects", href: "#", icon: FolderKanban },
  { label: "Approvals", href: "#", icon: BadgeCheck },
  { label: "Invoices", href: "#", icon: ReceiptText },
  { label: "Time entries", href: "#", icon: Clock },
  { label: "Files & notes", href: "#", icon: FileText },
];

const connect: NavItem[] = [
  { label: "Client portal", href: "#", icon: PanelsTopLeft },
  { label: "Archive", href: "#", icon: Archive },
];

function NavLink({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
        item.active
          ? "bg-studio-elevated text-studio-fg"
          : "text-studio-muted hover:bg-studio-elevated/50 hover:text-studio-fg"
      }`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <p className="px-3 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-wider text-studio-muted/70">
      {children}
    </p>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-studio-border bg-studio-panel-2 lg:flex">
      {/* Workspace switcher */}
      <button className="m-3 flex items-center gap-3 rounded-xl border border-studio-border px-3 py-2.5 text-left transition-colors hover:bg-studio-elevated/50">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-lime text-sm font-bold text-studio-bg">
          M
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-studio-fg">
            My studio
          </span>
          <span className="block truncate text-xs text-studio-muted">
            Solo workspace
          </span>
        </span>
        <ChevronsUpDown className="h-4 w-4 shrink-0 text-studio-muted" />
      </button>

      <nav className="flex-1 overflow-y-auto px-3">
        <SectionLabel>Workspace</SectionLabel>
        <div className="space-y-0.5">
          {workspace.map((i) => (
            <NavLink key={i.label} item={i} />
          ))}
        </div>
        <SectionLabel>Connect</SectionLabel>
        <div className="space-y-0.5">
          {connect.map((i) => (
            <NavLink key={i.label} item={i} />
          ))}
        </div>
      </nav>

      {/* Footer */}
      <div className="border-t border-studio-border p-3">
        <div className="space-y-0.5">
          <NavLink item={{ label: "Settings", href: "/account", icon: Settings }} />
          <NavLink item={{ label: "Help & feedback", href: "#", icon: LifeBuoy }} />
        </div>
        <div className="mt-3 flex items-center gap-3 rounded-lg px-3 py-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-grape text-xs font-bold text-white">
            A
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm text-studio-fg">Alix</span>
            <span className="block truncate text-xs text-studio-muted">
              Studio owner
            </span>
          </span>
        </div>
      </div>
    </aside>
  );
}
