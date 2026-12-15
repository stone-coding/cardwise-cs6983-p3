export type NavLink = { href: string; label: string };

const USER_LINKS: NavLink[] = [
  { href: "/", label: "Dashboard" },
  { href: "/optimizer", label: "Optimizer" },
  { href: "/compare", label: "Compare" },
  { href: "/cpp", label: "Points value" },
  { href: "/tracker", label: "Bonus tracker" },
  { href: "/annual-fee", label: "Annual fee" },
  { href: "/wallet", label: "Wallet" },
];

const ADMIN_LINK: NavLink = { href: "/admin", label: "Admin" };

/** Site navigation links. The admin link is display-only; `requireAdmin()` still guards /admin. */
export function navLinksFor(isAdmin: boolean): NavLink[] {
  return isAdmin ? [...USER_LINKS, ADMIN_LINK] : USER_LINKS;
}

/** Whether `href` is the current page: exact for the dashboard, path-segment prefix otherwise. */
export function isActive(pathname: string, href: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (href === "/") return path === "/";
  return path === href || path.startsWith(`${href}/`);
}
