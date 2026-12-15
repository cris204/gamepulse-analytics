import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, Panel } from "@/components/ui/panel";
import { MatchTable } from "@/features/matches/match-table";
import { ChampionFilter } from "@/features/matches/champion-filter";
import { DateRangeFilter } from "@/features/matches/date-range-filter";
import { clearFiltersHref, countActiveFilters } from "@/features/matches/filter-links";
import { MatchFilters } from "@/features/matches/match-filters";
import {
  matchesQuerySchema,
  toLinkParams,
  type Dir,
  type Sort,
} from "@/lib/contracts/matches-query";
import { buildHref, flattenParams, type RawSearchParams } from "@/lib/url";
import { getAnalyticsRepository } from "@/services";

export const metadata: Metadata = { title: "Matches" };

const PATHNAME = "/matches";

const ORDER_LABELS = {
  date: { desc: "newest first", asc: "oldest first" },
  kda: { desc: "highest KDA first", asc: "lowest KDA first" },
} as const satisfies Record<Sort, Record<Dir, string>>;

/** Static shell: rendered at build time. Only <MatchHistory> depends on the URL. */
export default function MatchesPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <h1 className="text-xl font-semibold">Match history</h1>
      <Suspense fallback={<MatchHistorySkeleton />}>
        <MatchHistory searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MatchHistory({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const params = flattenParams(await searchParams);
  const parsed = matchesQuerySchema.safeParse(params);

  if (!parsed.success) {
    return (
      <Panel title="All matches">
        <EmptyState
          title="Invalid parameters"
          message="A page, sort or filter value in the URL is not valid."
        />
        <p className="text-center text-sm">
          <Link href={PATHNAME} className="text-accent hover:underline">
            Reset to all matches
          </Link>
        </p>
      </Panel>
    );
  }

  const repository = getAnalyticsRepository();
  const query = parsed.data;
  const [result, { champions }] = await Promise.all([
    repository.getMatches(query),
    repository.getFilterOptions(),
  ]);
  // Links carry only validated, non-default params; unknown URL input is never echoed back.
  const linkParams = toLinkParams(query);
  const filtered = countActiveFilters(query) > 0;

  const from = result.items.length === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const to = from === 0 ? 0 : from + result.items.length - 1;
  // Filters apply to the whole dataset, so the description says how many matches passed them.
  const filterNote = filtered
    ? ` (filtered from ${result.meta.totalMatchRows}; filters apply to the whole dataset)`
    : "";
  const description =
    result.total === 0
      ? `0 matches${filterNote}.`
      : `Showing ${from}–${to} of ${result.total} matches${filterNote}, ${ORDER_LABELS[query.sort][query.dir]}. Remakes are listed but excluded from metrics and result filters.`;

  return (
    <Panel title="All matches" description={description}>
      <div className="flex flex-col gap-4">
        <MatchFilters pathname={PATHNAME} params={linkParams} filters={query} />
        <ChampionFilter
          pathname={PATHNAME}
          params={linkParams}
          champions={champions}
          selected={query.championId}
        />
        <DateRangeFilter pathname={PATHNAME} params={linkParams} from={query.from} to={query.to} />
        {query.role !== undefined && (
          <p className="text-xs text-muted">
            Role filters exclude matches without a lane role, such as ARAM.
          </p>
        )}
        {result.items.length === 0 ? (
          <MatchHistoryEmpty
            filtered={filtered}
            total={result.total}
            totalPages={result.totalPages}
            clearHref={clearFiltersHref(PATHNAME, linkParams)}
            firstPageHref={buildHref(PATHNAME, linkParams, {})}
          />
        ) : (
          <>
            <MatchTable
              matches={result.items}
              pathname={PATHNAME}
              params={linkParams}
              sort={query.sort}
              dir={query.dir}
            />
            <Pagination
              pathname={PATHNAME}
              params={linkParams}
              page={result.page}
              totalPages={result.totalPages}
            />
          </>
        )}
      </div>
    </Panel>
  );
}

/** Distinguishes an empty dataset, filters without results and a page past the end. */
function MatchHistoryEmpty({
  filtered,
  total,
  totalPages,
  clearHref,
  firstPageHref,
}: {
  filtered: boolean;
  total: number;
  totalPages: number;
  clearHref: string;
  firstPageHref: string;
}) {
  if (total > 0) {
    return (
      <EmptyLink
        title="Page out of range"
        message={`There are only ${totalPages} pages.`}
        href={firstPageHref}
        label="Go to the first page"
      />
    );
  }
  if (filtered) {
    return (
      <EmptyLink
        title="No matches for these filters"
        message="No match in the dataset meets every selected filter."
        href={clearHref}
        label="Clear filters"
      />
    );
  }
  return <EmptyState title="No matches" message="The dataset contains no matches yet." />;
}

function EmptyLink({
  title,
  message,
  href,
  label,
}: {
  title: string;
  message: string;
  href: string;
  label: string;
}) {
  return (
    <>
      <EmptyState title={title} message={message} />
      <p className="text-center text-sm">
        <Link href={href} className="text-accent hover:underline">
          {label}
        </Link>
      </p>
    </>
  );
}

function MatchHistorySkeleton() {
  return (
    <div
      className="h-96 animate-pulse rounded-xl border border-line bg-panel"
      role="status"
      aria-label="Loading matches"
    />
  );
}
