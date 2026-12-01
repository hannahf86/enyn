/**
 * The sidebar, as data. One list, so a page cannot quietly exist without
 * a way to reach it and the nav cannot point at a page that is gone.
 */
export type NavItem = { href: string; label: string; icon: string };

export const NAV: NavItem[] = [
  { href: "/today", label: "Today", icon: "grid" },
  { href: "/projects", label: "Projects", icon: "folder" },
  { href: "/calendar", label: "Calendar", icon: "calendar" },
  { href: "/inbox", label: "Inbox", icon: "message" },
  { href: "/clients", label: "Clients", icon: "person" },
  { href: "/notes", label: "Notes", icon: "note" },
  // "Growth" in the original designs. Renamed because it plans posts and
  // nothing else: no follower counts, no engagement, nothing to grow a
  // number against.
  { href: "/social", label: "Social media plan", icon: "chart" },
  { href: "/finances", label: "Finances", icon: "wallet" },
];
