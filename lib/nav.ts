/**
 * The sidebar, as data. One list, so a page cannot quietly exist without
 * a way to reach it and the nav cannot point at a page that is gone.
 */
export type NavItem = { href: string; label: string; icon: string };

/**
 * Two groups, because the sketch has six items and the app has nine.
 *
 * The first six are the ones drawn: the places you go on purpose. The
 * rest are real screens with real data and burying them would be worse
 * than a slightly longer list — but they are not the spine, so they sit
 * below a rule.
 */
export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "grid" },
  { href: "/calendar", label: "Schedule", icon: "calendar" },
  { href: "/clients", label: "Clients", icon: "person" },
  { href: "/projects", label: "Projects", icon: "folder" },
  { href: "/finances", label: "Finance", icon: "wallet" },
];

export const NAV_MORE: NavItem[] = [
  { href: "/inbox", label: "Messages", icon: "message" },
  { href: "/notes", label: "Notes", icon: "note" },
  // "Growth" in the original designs. Renamed because it plans posts and
  // nothing else: no follower counts, no engagement, nothing to grow a
  // number against.
  { href: "/social", label: "Content plan", icon: "chart" },
];
