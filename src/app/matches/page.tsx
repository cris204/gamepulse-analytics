import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, Panel } from "@/components/ui/panel";
import { MatchTable } from "@/features/matches/match-table";
import {
  DEFAULT_DIR,
  DEFAULT_PAGE_SIZE,
  DEFAULT_SORT,
  type Dir,
  type Sort,
  matchesQuerySchema,
} from "@/lib/contracts/matches-query";
import { flattenParams, type RawSearchParams } from "@/lib/url";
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
          title="Invalid page parameters"
          message="The page number or page size in the URL is not valid."
        />
        <p className="text-center text-sm">
          <Link href={PATHNAME} className="text-accent hover:underline">
            Go to the first page
          </Link>
        </p>
      </Panel>
    );
  }

  const result = await getAnalyticsRepository().getMatches(parsed.data);
  // Links carry only validated, non-default params; unknown URL input is never echoed back.
  const linkParams: Record<string, string> = {};
  if (parsed.data.pageSize !== DEFAULT_PAGE_SIZE) {
    linkParams.pageSize = String(parsed.data.pageSize);
  }

  if (parsed.data.sort !== DEFAULT_SORT) {
    linkParams.sort = parsed.data.sort;
  }

  if (parsed.data.dir !== DEFAULT_DIR) {
    linkParams.dir = parsed.data.dir;
  }

  const from = result.items.length === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const to = from === 0 ? 0 : from + result.items.length - 1;

  return (
    <Panel
      title="All matches"
      description={`Showing ${from}–${to} of ${result.total} matches, ${ORDER_LABELS[parsed.data.sort][parsed.data.dir]}. Remakes are listed but excluded from metrics.`}
    >
      {result.items.length === 0 ? (
        <>
          <EmptyState
            title={result.total === 0 ? "No matches" : "Page out of range"}
            message={
              result.total === 0
                ? "The dataset contains no matches yet."
                : `There are only ${result.totalPages} pages.`
            }
          />
          {result.total > 0 && (
            <p className="text-center text-sm">
              <Link href={PATHNAME} className="text-accent hover:underline">
                Go to the first page
              </Link>
            </p>
          )}
        </>
      ) : (
        <div className="flex flex-col gap-4">
          <MatchTable
            matches={result.items}
            pathname={PATHNAME}
            params={linkParams}
            sort={parsed.data.sort}
            dir={parsed.data.dir}
          />
          <Pagination
            pathname={PATHNAME}
            params={linkParams}
            page={result.page}
            totalPages={result.totalPages}
          />
        </div>
      )}
    </Panel>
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
