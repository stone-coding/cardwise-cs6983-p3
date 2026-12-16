"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActive, navLinksFor } from "@/app/nav-links";

/** Primary site navigation. Wraps onto extra lines at narrow widths instead of scrolling. */
export function SiteNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname() ?? "/";
  return (
    <nav aria-label="Main" className="px-6 pb-3">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {navLinksFor(isAdmin).map(({ href, label }) => {
          const current = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={
                  current
                    ? "font-semibold text-slate-900 underline underline-offset-4"
                    : "text-slate-700 hover:text-slate-900 hover:underline"
                }
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
