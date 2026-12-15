import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, Panel } from "@/components/ui/panel";
import { StatCard } from "@/components/ui/stat-card";
import { ChampionTable } from "@/features/champions/champion-table";
import { clearFiltersHref, countActiveFilters } from "@/features/matches/filter-links";
import { MatchFilters } from "@/features/matches/match-filters";
import { championsLinkParams, championsQuerySchema } from "@/lib/contracts/champions-query";
import { formatKda, formatPercent } from "@/lib/format";
import { MIN_CHAMPION_GAMES, pickHighlights, type ChampionStats } from "@/lib/metrics/champions";
import { flattenParams, type RawSearchParams } from "@/lib/url";
import { getAnalyticsRepository } from "@/services";
import { DetailColumnsToggle } from "@/features/champions/detail-columns-toggle";

export const metadata: Metadata = { title: "Champions" };

const PATHNAME = "/champions";

/** Static shell: rendered at build time. Only <ChampionStatsPanel> depends on the URL. */
export default function ChampionsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <h1 className="text-xl font-semibold">Champions</h1>
      <Suspense fallback={<ChampionsSkeleton />}>
        <ChampionStatsPanel searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ChampionStatsPanel({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const parsed = championsQuerySchema.safeParse(flattenParams(await searchParams));

  if (!parsed.success) {
    return (
      <Panel title="Champion performance">
        <EmptyState
          title="Invalid parameters"
          message="A queue or role value in the URL is not valid."
        />
        <p className="text-center text-sm">
          <Link href={PATHNAME} className="text-accent hover:underline">
            Reset to all champions
          </Link>
        </p>
      </Panel>
    );
  }

  const query = parsed.data;
  const result = await getAnalyticsRepository().getChampions(query);
  const { bestWinRate, bestKda } = pickHighlights(result.champions);
  // Links carry only validated filters; unknown URL input is never echoed back.
  const linkParams = championsLinkParams(query);
  const filtered = countActiveFilters(query) > 0;

  const scope = filtered
    ? `${result.matchesInScope} of ${result.meta.totalMatchRows} matches (filters apply to the whole dataset)`
    : `${result.matchesInScope} matches`;
  const description = `Stats from ${scope}. Remakes are excluded from win rate and KDA; champions with fewer than ${MIN_CHAMPION_GAMES} games are marked "Low sample".`;

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Highlights" className="grid gap-4 sm:grid-cols-2">
        <HighlightCard
          label="Best win rate"
          stats={bestWinRate}
          value={(s) => formatPercent(s.metrics.winRate)}
        />
        <HighlightCard
          label="Best KDA"
          stats={bestKda}
          value={(s) => formatKda(s.metrics.kda, s.metrics.totalDeaths)}
        />
      </section>

      <Panel title="Champion performance" description={description}>
        <div className="flex flex-col gap-4">
          <MatchFilters
            pathname={PATHNAME}
            params={linkParams}
            filters={query}
            groups={["queue", "role"]}
          />
          {query.role !== undefined && (
            <p className="text-xs text-muted">
              Role filters exclude matches without a lane role, such as ARAM.
            </p>
          )}
          {result.champions.length === 0 ? (
            <ChampionsEmpty
              filtered={filtered}
              clearHref={clearFiltersHref(PATHNAME, linkParams)}
            />
          ) : (
            <DetailColumnsToggle>
              <ChampionTable champions={result.champions} params={linkParams} />
            </DetailColumnsToggle>
          )}
        </div>
      </Panel>
    </div>
  );
}

/** Best champion for one metric; explains the minimum when nobody qualifies. */
function HighlightCard({
  label,
  stats,
  value,
}: {
  label: string;
  stats: ChampionStats | undefined;
  value: (stats: ChampionStats) => string;
}) {
  if (stats === undefined) {
    return (
      <StatCard
        label={label}
        value="—"
        detail={`Needs a champion with ${MIN_CHAMPION_GAMES}+ games`}
      />
    );
  }
  return (
    <StatCard
      label={label}
      value={stats.championName}
      detail={`${value(stats)} over ${stats.metrics.matches} games`}
      definition={`Highest among champions with at least ${MIN_CHAMPION_GAMES} games; ties go to more games.`}
    />
  );
}

function ChampionsEmpty({ filtered, clearHref }: { filtered: boolean; clearHref: string }) {
  if (!filtered) {
    return <EmptyState title="No matches" message="The dataset contains no matches yet." />;
  }
  return (
    <>
      <EmptyState
        title="No matches for these filters"
        message="No match in the dataset meets every selected filter."
      />
      <p className="text-center text-sm">
        <Link href={clearHref} className="text-accent hover:underline">
          Clear filters
        </Link>
      </p>
    </>
  );
}

function ChampionsSkeleton() {
  return (
    <div
      className="h-96 animate-pulse rounded-xl border border-line bg-panel"
      role="status"
      aria-label="Loading champion stats"
    />
  );
}
