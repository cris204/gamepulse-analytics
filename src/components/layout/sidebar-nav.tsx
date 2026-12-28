"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { NAV_ITEMS } from "./nav-items";

interface Props {
  onNavigate?: () => void;
}

/**
 * On dynamic routes such as /matches/[matchId] the pathname is unknown at build time, so
 * usePathname suspends. Until it resolves, the same links show without an active item.
 */
export function SidebarNav(props: Props) {
  return (
    <Suspense fallback={<NavList {...props} pathname={null} />}>
      <CurrentNavList {...props} />
    </Suspense>
  );
}

function CurrentNavList(props: Props) {
  return <NavList {...props} pathname={usePathname()} />;
}

function NavList({ onNavigate, pathname }: Props & { pathname: string | null }) {
  return (
    <ul className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ href, label, icon: Icon, available }) => {
        const active = href === "/" ? pathname === "/" : (pathname?.startsWith(href) ?? false);
        const base = "flex items-center gap-3 rounded-lg px-3 py-2 text-sm";
        if (!available) {
          return (
            <li key={href}>
              <span
                className={`${base} cursor-not-allowed text-muted/60`}
                aria-disabled="true"
                title="Coming soon"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
                <span className="ml-auto rounded border border-line px-1.5 text-[10px] uppercase tracking-wide">
                  Soon
                </span>
              </span>
            </li>
          );
        }
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`${base} transition-colors ${
                active
                  ? "bg-panel-raised font-medium text-ink"
                  : "text-muted hover:bg-panel-raised/60 hover:text-ink"
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? "text-accent" : ""}`} aria-hidden="true" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
