import Link from "next/link";
import { DataModeBadge } from "@/components/ui/data-mode-badge";
import { getAnalyticsRepository } from "@/services";
import { formatUtcDateTime } from "@/lib/format";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { SidebarNav } from "./sidebar-nav";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const meta = await getAnalyticsRepository().getMeta();
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-panel px-4 py-5 lg:flex">
        <Link href="/" className="mb-8 px-2" aria-label="GamePulse Analytics home">
          <Logo />
        </Link>
        <nav aria-label="Primary">
          <SidebarNav />
        </nav>
        <p className="mt-auto px-2 text-xs leading-relaxed text-muted">
          Unofficial project. Not endorsed by or affiliated with Riot Games.
        </p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="relative border-b border-line bg-canvas/95">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
            <MobileNav />
            <Link href="/" className="lg:hidden" aria-label="GamePulse Analytics home">
              <Logo withText={false} />
            </Link>
            <span className="text-sm font-medium">League of Legends</span>
            <div className="ml-auto flex flex-wrap items-center gap-3 text-xs text-muted">
              <DataModeBadge mode={meta.mode} provenance={meta.provenance} />
              <span>
                Data as of{" "}
                <time dateTime={meta.generatedAt} className="tabular-nums text-ink">
                  {formatUtcDateTime(meta.generatedAt)}
                </time>
              </span>
            </div>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
